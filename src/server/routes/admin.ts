import { jsonResponse, server } from "@komari-monitor/plugin-sdk";
import { resolveTargetForProbe } from "../services/targets";
import { resolveEffectiveUiSettings } from "../services/ui_config";
import { PluginSettings, SmokeTarget, UiSettings, normalizePluginSettings, normalizeThemeMode, normalizeUiStyle } from "../storage/store";
import { fetchNodesMap, getPluginConfig, getStore, isAdmin, parseJsonBody } from "../utils/http";
import { buildBucketFromRtts } from "../utils/stats";

export function registerAdminRoutes(onTargetsMutated: () => void): void {
  server.route("GET", "/api/plugin/smokeping/admin/state", async (req, res) => {
    if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
    const nodesMap = await fetchNodesMap();
    const cfg = await getPluginConfig();
    const uiSettings = resolveEffectiveUiSettings(getStore(), cfg);
    const nodes = Object.values(nodesMap).map((n) => ({
      uuid: n.uuid,
      name: n.name,
      region: String(n.region || ""),
      os: String(n.os || ""),
      arch: String(n.arch || ""),
      ipv4: String(n.ipv4 || ""),
      ipv6: String(n.ipv6 || ""),
    }));
    const targets = getStore().getTargets().map((t) => {
      const resolved = resolveTargetForProbe(t, nodesMap);
      return {
        ...t,
        target_mode: t.target_mode || "manual",
        target_ip_version: t.target_ip_version || "ipv4",
        resolved_host: resolved?.host || "",
      };
    });
    jsonResponse(res, { ok: true, targets, nodes, config: cfg, ui_settings: uiSettings });
  });

  server.route("GET", "/api/plugin/smokeping/admin/ui-settings", async (req, res) => {
    if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
    const cfg = await getPluginConfig();
    const uiSettings = resolveEffectiveUiSettings(getStore(), cfg);
    jsonResponse(res, { ok: true, ui_settings: uiSettings });
  });

  server.route("POST", "/api/plugin/smokeping/admin/ui-settings", (req, res) => {
    if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
    const body = parseJsonBody<Partial<UiSettings>>(req);
    if (!body) return jsonResponse(res, { ok: false, error: "invalid json" }, 400);
    const next = getStore().saveUiSettings({
      default_ui_style: body.default_ui_style !== undefined ? normalizeUiStyle(body.default_ui_style) : undefined,
      default_theme_mode: body.default_theme_mode !== undefined ? normalizeThemeMode(body.default_theme_mode) : undefined,
    });
    jsonResponse(res, { ok: true, ui_settings: next });
  });

  server.route("POST", "/api/plugin/smokeping/admin/settings", async (req, res) => {
    if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
    const body = parseJsonBody<Partial<PluginSettings>>(req);
    if (!body || typeof body !== "object") return jsonResponse(res, { ok: false, error: "invalid json" }, 400);
    const current = await getPluginConfig();
    const saved = getStore().savePluginSettings(normalizePluginSettings(body, normalizePluginSettings(current)), current);
    if (saved.compat_native_ping) {
      onTargetsMutated();
    }
    jsonResponse(res, { ok: true, config: { ...current, ...saved } });
  });

  server.route("POST", "/api/plugin/smokeping/admin/targets", async (req, res) => {
    if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
    const body = parseJsonBody<Partial<SmokeTarget>>(req);
    if (!body) return jsonResponse(res, { ok: false, error: "invalid json" }, 400);
    const mode = body.target_mode === "node" ? "node" : "manual";
    if (mode === "node") {
      const targetNodeUuid = String(body.target_node_uuid || "").trim();
      if (!targetNodeUuid) return jsonResponse(res, { ok: false, error: "target_node_uuid is required" }, 400);
      const nodesMap = await fetchNodesMap();
      const targetNode = nodesMap[targetNodeUuid];
      if (!targetNode) return jsonResponse(res, { ok: false, error: "target node not found" }, 400);
      const ipVer = body.target_ip_version === "ipv6" ? "ipv6" : "ipv4";
      const ipVal = ipVer === "ipv6" ? String(targetNode.ipv6 || "").trim() : String(targetNode.ipv4 || "").trim();
      if (!ipVal) {
        return jsonResponse(res, { ok: false, error: `selected node has no ${ipVer.toUpperCase()} address` }, 400);
      }
      body.target_mode = "node";
      body.target_node_uuid = targetNodeUuid;
      body.target_ip_version = ipVer;
      if (!body.probe_type || body.probe_type === "icmp" || body.probe_type === "icmp6") {
        body.probe_type = ipVer === "ipv6" ? "icmp6" : "icmp";
      }
      if (!String(body.name || "").trim()) {
        body.name = `${targetNode.name} (${ipVer.toUpperCase()})`;
      }
    } else {
      if (!String(body.host || "").trim()) {
        return jsonResponse(res, { ok: false, error: "host is required" }, 400);
      }
      body.target_mode = "manual";
    }
    const cfg = await getPluginConfig();
    if (!String(body.name || "").trim()) {
      const ptype = String(body.probe_type || "icmp").toUpperCase();
      body.name = `${ptype} 探测靶点`;
    }
    if (body.step_sec === undefined && cfg.default_step_sec) body.step_sec = Number(cfg.default_step_sec);
    if (body.pings === undefined && cfg.default_pings) body.pings = Number(cfg.default_pings);
    if ((!Array.isArray(body.node_uuids) || body.node_uuids.length === 0) && Array.isArray(cfg.default_nodes) && cfg.default_nodes.length > 0) {
      body.node_uuids = cfg.default_nodes.map(String);
    }
    const saved = getStore().upsertTarget(body);
    onTargetsMutated();
    jsonResponse(res, { ok: true, target: saved });
  });

  server.route("DELETE", "/api/plugin/smokeping/admin/targets", async (req, res) => {
    if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
    const id = String(req.query.id || "").trim();
    if (!id) return jsonResponse(res, { ok: false, error: "id is required" }, 400);
    const existing = getStore().getTargetById(id);
    const removed = getStore().deleteTarget(id, req.query.keep_data !== "1");
    if (removed && existing?.native_owned && existing.native_task_id) {
      try {
        await server.call("admin:deletePingTask", { id: [existing.native_task_id] });
      } catch {
        // ignore cleanup failure
      }
    }
    jsonResponse(res, { ok: removed });
  });

  server.route("POST", "/api/plugin/smokeping/admin/simulate", (req, res) => {
    if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
    const body = parseJsonBody<{ target_id?: string; node_uuid?: string; points?: number }>(req);
    const targetId = String(body?.target_id || "").trim();
    const nodeUuid = String(body?.node_uuid || "").trim();
    const points = Math.max(10, Math.min(360, Number(body?.points || 180)));
    if (!targetId || !nodeUuid) {
      return jsonResponse(res, { ok: false, error: "target_id and node_uuid required" }, 400);
    }
    const s = getStore();
    if (!s.getTargetById(targetId)) {
      return jsonResponse(res, { ok: false, error: "target not found" }, 404);
    }
    const nowMin = Math.floor(Date.now() / 60000) * 60;
    for (let i = points - 1; i >= 0; i--) {
      const ts = nowMin - i * 60;
      const base = 65 + Math.sin(i / 14) * 3;
      const burst = i % 37 === 0 ? 35 : (i % 19 === 0 ? 12 : 1.8);
      const rtts: number[] = [];
      const lose = i % 53 === 0 ? 2 : (i % 29 === 0 ? 1 : 0);
      for (let k = 0; k < 20 - lose; k++) {
        const jitter = Math.pow(k / 19, 2) * burst + Math.random() * 1.4;
        rtts.push(Math.round((base + jitter) * 10) / 10);
      }
      const b = buildBucketFromRtts(ts, rtts, 20, lose);
      s.ingestBucket(targetId, nodeUuid, b, i === 0);
    }
    jsonResponse(res, { ok: true, generated: points });
  });
}
