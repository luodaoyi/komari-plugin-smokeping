/**
 * Komari SmokePing 烟雾监控插件入口
 *
 * 路由规划：
 * - Agent 端（凭 ?token=<agent_token> 或 POST body.token 由 Komari IdentityMiddleware 鉴权为 principal.type === "agent"）：
 *   - GET  /api/plugin/smokeping/targets       获取分配给当前节点的启用的 SmokePing 探测靶点
 *   - POST /api/plugin/smokeping/ingest        上报单轮突发（默认 20 包）RTT 数组并写入 4 级 RRA
 * - 前端展示（受配置项 public_visible 控制，默认公开可读）：
 *   - GET  /api/plugin/smokeping/summary       获取分组、靶点、关联节点与最新延迟/丢包摘要
 *   - GET  /api/plugin/smokeping/series        获取指定 (target_id, node_uuid, range) 烟雾序列与图例统计
 * - 管理端（仅 admin 用户或 API Key）：
 *   - GET    /api/plugin/smokeping/admin/state   获取所有靶点与 Komari 全部节点列表
 *   - POST   /api/plugin/smokeping/admin/targets 新增或更新靶点
 *   - DELETE /api/plugin/smokeping/admin/targets 删除靶点（?id=xxx）
 *   - POST   /api/plugin/smokeping/admin/simulate 生成模拟烟雾数据用于离线/前端验收
 * - RPC：
 *   - plugin:smokeping:summary
 *   - plugin:smokeping:series
 */

import { definePlugin, jsonResponse, server, textResponse } from "@komari-monitor/plugin-sdk";
import type { Client, PluginRequest } from "@komari-monitor/plugin-sdk";
import { buildBucketFromRtts, computeRangeLegend } from "./stats";
import { ProbeType, RRA_CONFIG, RangeKey, SmokeStore, SmokeTarget } from "./store";
import { renderSmokeSvg } from "./svg";
import { SMOKEPING_WIDGET_HTML } from "./widget";
import { syncNativeFallbackOnce } from "./native_compat";

declare const require: (name: string) => any;
const path = require("path");

let store: SmokeStore;

function getStore(): SmokeStore {
  if (!store) {
    const dir = typeof __storageDir__ !== "undefined" && __storageDir__
      ? __storageDir__
      : ".smokeping-data";
    store = new SmokeStore(dir);
  }
  return store;
}

function isAdmin(req: PluginRequest): boolean {
  const p = req.context?.principal;
  if (!p) return req.context?.role === "admin";
  return p.type === "user" || p.type === "api_key" || (Array.isArray(p.roles) && p.roles.includes("admin"));
}

function getAgentUuid(req: PluginRequest): string {
  const p = req.context?.principal;
  if (p?.type === "agent" && p.client_uuid) return String(p.client_uuid);
  if (req.context?.client_uuid) return String(req.context.client_uuid);
  return "";
}

function parseJsonBody<T = Record<string, unknown>>(req: PluginRequest): T | null {
  try {
    if (!req.body || !req.body.trim()) return {} as T;
    return JSON.parse(req.body) as T;
  } catch {
    return null;
  }
}

async function fetchNodesMap(): Promise<Record<string, Client>> {
  try {
    const res = await server.call("common:getNodes");
    if (res && typeof res === "object" && !Array.isArray(res)) {
      if ("uuid" in res && typeof (res as Client).uuid === "string") {
        const single = res as Client;
        return { [single.uuid]: single };
      }
      return res as Record<string, Client>;
    }
  } catch {
    // ignore
  }
  return {};
}

async function isPublicAllowed(req: PluginRequest): Promise<boolean> {
  if (isAdmin(req)) return true;
  try {
    const cfg = await server.getConfig<Record<string, unknown>>();
    return cfg.public_visible !== false;
  } catch {
    return true;
  }
}

async function maybeSendAlert(target: SmokeTarget, nodeUuid: string, lossPct: number): Promise<void> {
  try {
    const cfg = await server.getConfig<Record<string, unknown>>();
    const threshold = Number(cfg.alert_loss_pct ?? 25);
    const cooldownMin = Math.max(1, Number(cfg.alert_cooldown_min ?? 30));
    if (!Number.isFinite(threshold) || threshold <= 0) return;

    const s = getStore();
    const alerts = s.loadAlerts();
    const key = `${target.id}__${nodeUuid}`;
    const prev = alerts[key] || { consecutive_bad: 0, last_alert_ts: 0, in_alert: false };
    const now = Math.floor(Date.now() / 1000);

    if (lossPct >= threshold) {
      prev.consecutive_bad += 1;
      if (prev.consecutive_bad >= 2 && now - prev.last_alert_ts >= cooldownMin * 60) {
        prev.last_alert_ts = now;
        prev.in_alert = true;
        alerts[key] = prev;
        s.saveAlerts(alerts);

        const nodes = await fetchNodesMap();
        const nodeName = nodes[nodeUuid]?.name || nodeUuid;
        await server.call("admin:sendNotification", {
          event: {
            event: "SmokePing 丢包告警",
            message: `节点 [${nodeName}] 探测 [${target.name}] 连续 ${prev.consecutive_bad} 轮丢包率达 ${lossPct.toFixed(1)}%`,
            emoji: "🚨",
            time: new Date().toISOString(),
            clients: [{ uuid: nodeUuid }],
          },
        });
        return;
      }
    } else {
      if (prev.in_alert && prev.consecutive_bad > 0) {
        prev.in_alert = false;
      }
      prev.consecutive_bad = 0;
    }
    alerts[key] = prev;
    s.saveAlerts(alerts);
  } catch {
    // 告警发送失败不应阻塞数据入库
  }
}

function resolveTargetForProbe(
  t: SmokeTarget,
  nodesMap: Record<string, Client>
): { host: string; probeType: ProbeType } | null {
  if (t.target_mode === "node") {
    const targetNode = nodesMap[t.target_node_uuid];
    if (!targetNode) return null;
    const rawIp = t.target_ip_version === "ipv6"
      ? String(targetNode.ipv6 || "").trim()
      : String(targetNode.ipv4 || "").trim();
    if (!rawIp) return null;
    let probeType: ProbeType = t.probe_type;
    if (t.target_ip_version === "ipv6" && probeType === "icmp") probeType = "icmp6";
    if (t.target_ip_version === "ipv4" && probeType === "icmp6") probeType = "icmp";
    return { host: rawIp, probeType };
  }
  const host = String(t.host || "").trim();
  if (!host) return null;
  return { host, probeType: t.probe_type };
}

function redactTarget(t: SmokeTarget) {
  return {
    id: t.id,
    name: t.name,
    group: t.group,
    target_mode: t.target_mode || "manual",
    target_ip_version: t.target_mode === "node" ? (t.target_ip_version || "ipv4") : undefined,
    probe_type: t.probe_type,
    step_sec: t.step_sec,
    pings: t.pings,
    ping_interval_ms: t.ping_interval_ms,
    timeout_ms: t.timeout_ms,
    node_uuids: t.node_uuids,
    enabled: t.enabled,
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}

function buildSummaryPayload(nodesMap: Record<string, Client>) {
  const s = getStore();
  const targets = s.getTargets();
  const items = targets.map((t) => {
    const nodeBindings = (t.node_uuids.length ? t.node_uuids : Object.keys(nodesMap)).map((uuid) => {
      const latest = s.getLatestBucket(t.id, uuid);
      const node = nodesMap[uuid];
      return {
        uuid,
        name: node?.name || uuid.slice(0, 8),
        region: String(node?.region || ""),
        latest,
      };
    });
    return {
      ...redactTarget(t),
      nodes: nodeBindings,
    };
  });
  return { ok: true, server_time: Math.floor(Date.now() / 1000), targets: items };
}

function normalizeRange(raw?: string): RangeKey {
  if (
    raw === "3h" ||
    raw === "24h" ||
    raw === "3d" ||
    raw === "7d" ||
    raw === "30d" ||
    raw === "30h" ||
    raw === "10d" ||
    raw === "400d"
  ) {
    return raw;
  }
  return "24h";
}

definePlugin({
  async load() {
    console.log("[smokeping] 插件加载，存储目录:", typeof __storageDir__ !== "undefined" ? __storageDir__ : "local");
    getStore();

    // 1. 直接打开 SmokePing UI 的快捷跳转路由
    server.route("GET", "/api/plugin/smokeping/ui", async (req, res) => {
      if (!(await isPublicAllowed(req))) {
        return jsonResponse(res, { ok: false, error: "forbidden" }, 403);
      }
      res.statusCode = 302;
      res.setHeader("Location", "/api/plugin/smokeping/public.html");
      res.end("");
    });

    // 2. 健康检查
    server.route("GET", "/api/plugin/smokeping/health", (_req, res) => {
      jsonResponse(res, { ok: true, plugin: "smokeping", version: "0.4.2", time: Math.floor(Date.now() / 1000) });
    });

    // 2.5 直接渲染 SVG 图片（可直接用于 <img> 标签或下载）
    server.route("GET", "/api/plugin/smokeping/chart.svg", async (req, res) => {
      if (!(await isPublicAllowed(req))) {
        return jsonResponse(res, { ok: false, error: "forbidden" }, 403);
      }
      const targetId = String(req.query.target_id || "").trim();
      const nodeUuid = String(req.query.node_uuid || "").trim();
      const range = normalizeRange(String(req.query.range || "30h"));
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

    // 3. Agent 拉取自己待执行的 SmokePing 靶点列表
    server.route("GET", "/api/plugin/smokeping/targets", async (req, res) => {
      const clientUuid = getAgentUuid(req);
      if (!clientUuid) {
        return jsonResponse(res, { ok: false, error: "agent token required" }, 401);
      }
      const nodesMap = await fetchNodesMap();
      const targets = getStore()
        .getTargets()
        .filter((t) => t.enabled && (t.node_uuids.length === 0 || t.node_uuids.includes(clientUuid)))
        .map((t) => {
          const resolved = resolveTargetForProbe(t, nodesMap);
          if (!resolved) return null;
          return {
            id: t.id,
            name: t.name,
            host: resolved.host,
            probe_type: resolved.probeType,
            port: t.port,
            step_sec: t.step_sec,
            pings: t.pings,
            ping_interval_ms: t.ping_interval_ms,
            timeout_ms: t.timeout_ms,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      jsonResponse(res, { ok: true, client_uuid: clientUuid, server_time: Math.floor(Date.now() / 1000), targets });
    });

    // 4. Agent 上报一轮突发探测结果（20 个包）
    server.route("POST", "/api/plugin/smokeping/ingest", async (req, res) => {
      const clientUuid = getAgentUuid(req);
      if (!clientUuid) {
        return jsonResponse(res, { ok: false, error: "agent token required" }, 401);
      }
      const body = parseJsonBody<{
        target_id?: string;
        ts?: number;
        pings?: number;
        loss?: number;
        rtts?: Array<number | null>;
        batch?: Array<{ target_id?: string; ts?: number; pings?: number; loss?: number; rtts?: Array<number | null> }>;
      }>(req);
      if (!body) {
        return jsonResponse(res, { ok: false, error: "invalid json" }, 400);
      }

      const items = Array.isArray(body.batch) && body.batch.length > 0 ? body.batch : [body];
      const s = getStore();
      const targetsById = new Map(s.getTargets().map((t) => [t.id, t]));
      const accepted: string[] = [];

      for (const item of items) {
        const targetId = String(item.target_id || "").trim();
        const target = targetsById.get(targetId);
        if (!target || !target.enabled) continue;
        if (target.node_uuids.length > 0 && !target.node_uuids.includes(clientUuid)) continue;

        const rtts = Array.isArray(item.rtts) ? item.rtts : [];
        const tsSec = typeof item.ts === "number" && item.ts > 1_000_000_000
          ? Math.floor(item.ts)
          : Math.floor(Date.now() / 1000);
        const bucket = buildBucketFromRtts(
          tsSec,
          rtts,
          typeof item.pings === "number" ? item.pings : target.pings,
          typeof item.loss === "number" ? item.loss : undefined
        );
        s.ingestBucket(target.id, clientUuid, bucket, true);
        accepted.push(target.id);
        await maybeSendAlert(target, clientUuid, bucket.loss_pct);
      }

      jsonResponse(res, { ok: true, client_uuid: clientUuid, accepted });
    });

    // 5. 展示端：汇总靶点与节点列表
    server.route("GET", "/api/plugin/smokeping/summary", async (req, res) => {
      if (!(await isPublicAllowed(req))) {
        return jsonResponse(res, { ok: false, error: "forbidden" }, 403);
      }
      const nodesMap = await fetchNodesMap();
      jsonResponse(res, buildSummaryPayload(nodesMap));
    });

    // 6. 展示端：读取单个/全部四档时间跨度数据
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

    // 7. 管理端：查看完整靶点与在线节点列表
    server.route("GET", "/api/plugin/smokeping/admin/state", async (req, res) => {
      if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
      const nodesMap = await fetchNodesMap();
      const cfg = await server.getConfig<Record<string, unknown>>().catch((): Record<string, unknown> => ({}));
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
      jsonResponse(res, { ok: true, targets, nodes, config: cfg });
    });

    // 8. 管理端：新建或更新靶点
    server.route("POST", "/api/plugin/smokeping/admin/targets", async (req, res) => {
      if (!isAdmin(req)) return jsonResponse(res, { ok: false, error: "admin required" }, 403);
      const body = parseJsonBody<Partial<SmokeTarget>>(req);
      if (!body) {
        return jsonResponse(res, { ok: false, error: "invalid json" }, 400);
      }
      const mode = body.target_mode === "node" ? "node" : "manual";
      if (mode === "node") {
        const targetNodeUuid = String(body.target_node_uuid || "").trim();
        if (!targetNodeUuid) {
          return jsonResponse(res, { ok: false, error: "target_node_uuid is required" }, 400);
        }
        const nodesMap = await fetchNodesMap();
        const targetNode = nodesMap[targetNodeUuid];
        if (!targetNode) {
          return jsonResponse(res, { ok: false, error: "target node not found" }, 400);
        }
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
      const cfg = await server.getConfig<Record<string, unknown>>().catch((): Record<string, unknown> => ({}));
      if (!String(body.name || "").trim()) {
        const ptype = String(body.probe_type || "icmp").toUpperCase();
        body.name = `${ptype} 探测靶点`;
      }
      if (body.step_sec === undefined && cfg.default_step_sec) {
        body.step_sec = Number(cfg.default_step_sec);
      }
      if (body.pings === undefined && cfg.default_pings) {
        body.pings = Number(cfg.default_pings);
      }
      if ((!Array.isArray(body.node_uuids) || body.node_uuids.length === 0) && Array.isArray(cfg.default_nodes) && cfg.default_nodes.length > 0) {
        body.node_uuids = cfg.default_nodes.map(String);
      }
      const saved = getStore().upsertTarget(body);
      runNativeSync(24).catch(() => {});
      jsonResponse(res, { ok: true, target: saved });
    });

    // 9. 管理端：删除靶点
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

    // 10. 管理端：一键生成仿真 20 包数据用于前端烟雾效果验收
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
          const jitter = Math.pow((k / 19), 2) * burst + Math.random() * 1.4;
          rtts.push(Math.round((base + jitter) * 10) / 10);
        }
        const b = buildBucketFromRtts(ts, rtts, 20, lose);
        s.ingestBucket(targetId, nodeUuid, b, i === 0);
      }
      jsonResponse(res, { ok: true, generated: points });
    });

    // 11. 暴露给外部与 Hermes 的只读 RPC
    server.registerRPC("plugin:smokeping:summary", () => {
      return buildSummaryPayload({});
    });

    server.registerRPC("plugin:smokeping:series", (...params: unknown[]) => {
      const p = (params.length > 1 ? params[1] : params[0]) as Record<string, unknown> | undefined;
      const targetId = String(p?.target_id || "");
      const nodeUuid = String(p?.node_uuid || "");
      const range = normalizeRange(String(p?.range || "30h"));
      if (!targetId || !nodeUuid) return { ok: false, error: "target_id and node_uuid required" };
      const buckets = getStore().queryRange(targetId, nodeUuid, range);
      return { ok: true, range, legend: computeRangeLegend(buckets), buckets };
    });

    let syncInFlight = false;
    async function runNativeSync(hoursBack: number) {
      if (syncInFlight) return;
      syncInFlight = true;
      try {
        const cfg = await server.getConfig<Record<string, unknown>>().catch((): Record<string, unknown> => ({}));
        if (cfg.compat_native_ping === false) return;
        const nodesMap = await fetchNodesMap();
        await syncNativeFallbackOnce({
          rpc: server,
          store: getStore(),
          nodesMap,
          resolveTarget: resolveTargetForProbe,
          hoursBack,
        });
      } catch {
        // ignore fallback sync errors
      } finally {
        syncInFlight = false;
      }
    }

    // 12. 每分钟同步原版 Agent 的 Komari 原生 Ping 记录（与 20 连发平滑共存）
    server.cron("* * * * *", () => {
      runNativeSync(1).catch(() => {});
    });

    // 启动 2 秒后立刻回填最近 24 小时原生历史记录，装完插件立即可出图
    setTimeout(() => {
      runNativeSync(24).catch(() => {});
    }, 2000);

    // 13. 注入现代化悬浮 GUI 小组件（前台展示）+ 后台设置弹窗内嵌管理
    try {
      const cfg = await server.getConfig<Record<string, unknown>>();
      if (cfg.inject_nav !== false) {
        server.injectHTML("", SMOKEPING_WIDGET_HTML);
      }
    } catch {
      server.injectHTML("", SMOKEPING_WIDGET_HTML);
    }
  },

  unload() {
    console.log("[smokeping] 插件卸载");
  },
});
