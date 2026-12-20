import { jsonResponse, server, textResponse } from "@komari-monitor/plugin-sdk";
import { PLUGIN_VERSION, WIDGET_CSS, WIDGET_JS } from "../generated/widget_bundle";
import { renderSmokeSvg } from "../render/svg";
import { buildSummaryPayload, normalizeRange, redactTarget } from "../services/targets";
import { resolveEffectiveUiSettings } from "../services/ui_config";
import { RRA_CONFIG, RangeKey } from "../storage/store";
import { fetchNodesMap, getPluginConfig, getStore, isPublicAllowed } from "../utils/http";
import { computeRangeLegend } from "../utils/stats";

export function registerPublicRoutes(): void {
  server.route("GET", "/api/plugin/smokeping/ui", async (req, res) => {
    if (!(await isPublicAllowed(req))) {
      return jsonResponse(res, { ok: false, error: "forbidden" }, 403);
    }
    res.statusCode = 302;
    res.setHeader("Location", "/api/plugin/smokeping/public.html");
    res.end("");
  });

  server.route("GET", "/api/plugin/smokeping/health", (_req, res) => {
    jsonResponse(res, { ok: true, plugin: "smokeping", version: PLUGIN_VERSION, time: Math.floor(Date.now() / 1000) });
  });

  server.route("GET", "/api/plugin/smokeping/ui-config", async (_req, res) => {
    const cfg = await getPluginConfig();
    const ui = resolveEffectiveUiSettings(getStore(), cfg);
    res.setHeader("Cache-Control", "no-store");
    jsonResponse(res, {
      ok: true,
      version: PLUGIN_VERSION,
      default_ui_style: ui.default_ui_style,
      default_theme_mode: ui.default_theme_mode,
      inject_nav: cfg.inject_nav !== false,
      updated_at: ui.updated_at,
    });
  });

  server.route("GET", "/api/plugin/smokeping/assets/widget.js", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    textResponse(res, WIDGET_JS, 200, "application/javascript; charset=utf-8");
  });

  server.route("GET", "/api/plugin/smokeping/assets/widget.css", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    textResponse(res, WIDGET_CSS, 200, "text/css; charset=utf-8");
  });

  server.route("GET", "/api/plugin/smokeping/chart.svg", async (req, res) => {
    if (!(await isPublicAllowed(req))) {
      return jsonResponse(res, { ok: false, error: "forbidden" }, 403);
    }
    const targetId = String(req.query.target_id || "").trim();
    const nodeUuid = String(req.query.node_uuid || "").trim();
    const range = normalizeRange(String(req.query.range || "24h"));
    const theme = req.query.theme === "light" ? "light" : "dark";
    const s = getStore();
    const target = targetId ? s.getTargetById(targetId) : s.getTargets()[0];
    if (!target) {
      return textResponse(res, "target not found", 404);
    }
    const nodesMap = await fetchNodesMap();
    const resolvedNode = nodeUuid || target.node_uuids[0] || Object.keys(nodesMap)[0] || "";
    if (!resolvedNode) {
      return textResponse(res, "node not found", 404);
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const buckets = s.queryRange(target.id, resolvedNode, range, nowSec);
    const cfg = RRA_CONFIG[range];
    const svg = renderSmokeSvg({
      target,
      nodeName: nodesMap[resolvedNode]?.name || resolvedNode.slice(0, 8),
      range,
      stepSec: cfg.stepSec,
      windowSec: cfg.windowSec,
      nowSec,
      buckets,
      theme,
    });
    res.setHeader("Cache-Control", "no-store");
    return textResponse(res, svg, 200, "image/svg+xml; charset=utf-8");
  });

  server.route("GET", "/api/plugin/smokeping/summary", async (req, res) => {
    if (!(await isPublicAllowed(req))) {
      return jsonResponse(res, { ok: false, error: "forbidden" }, 403);
    }
    const nodesMap = await fetchNodesMap();
    jsonResponse(res, buildSummaryPayload(nodesMap));
  });

  server.route("GET", "/api/plugin/smokeping/series", async (req, res) => {
    if (!(await isPublicAllowed(req))) {
      return jsonResponse(res, { ok: false, error: "forbidden" }, 403);
    }
    const targetId = String(req.query.target_id || "").trim();
    const nodeUuid = String(req.query.node_uuid || "").trim();
    const rangeRaw = String(req.query.range || "all").trim();
    if (!targetId || !nodeUuid) {
      return jsonResponse(res, { ok: false, error: "target_id and node_uuid are required" }, 400);
    }

    const s = getStore();
    const target = s.getTargetById(targetId);
    if (!target) {
      return jsonResponse(res, { ok: false, error: "target not found" }, 404);
    }

    const ranges: RangeKey[] = rangeRaw === "all" ? ["3h", "24h", "3d", "7d", "30d", "400d"] : [normalizeRange(rangeRaw)];
    const nowSec = Math.floor(Date.now() / 1000);
    const data: Record<string, unknown> = {};
    for (const rk of ranges) {
      const buckets = s.queryRange(targetId, nodeUuid, rk, nowSec);
      data[rk] = {
        step_sec: RRA_CONFIG[rk].stepSec,
        window_sec: RRA_CONFIG[rk].windowSec,
        legend: computeRangeLegend(buckets),
        buckets,
      };
    }
    jsonResponse(res, { ok: true, target: redactTarget(target), node_uuid: nodeUuid, server_time: nowSec, ranges: data });
  });
}
