import type { Client } from "@komari-monitor/plugin-sdk";
import { ProbeType, SmokeStore, SmokeTarget } from "../storage/store";
import type { SmokeBucket } from "../utils/stats";

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isIpv4(raw: string): boolean {
  const m = IPV4_RE.exec(raw);
  if (!m) return false;
  return m.slice(1).every((part) => {
    const n = Number(part);
    return Number.isInteger(n) && n >= 0 && n <= 255;
  });
}

function isIpv6(raw: string): boolean {
  return raw.includes(":") && /^[0-9a-fA-F:.]+$/.test(raw);
}

export function maskIpLiteral(raw: string): string {
  const s = raw.trim();
  if (isIpv4(s)) {
    const [a, b] = s.split(".");
    return `${a}.${b}.*.*`;
  }
  if (isIpv6(s)) {
    const groups = s.split(":").filter((g) => g.length > 0);
    if (groups.length >= 2) {
      return `${groups[0]}:${groups[1]}:****:****`;
    }
    return "****:****";
  }
  return s;
}

export function maskHostOrUrl(raw: string, mask: boolean): string {
  const input = String(raw || "").trim();
  if (!input || !mask) return input;

  // HTTP(S) URL: mask IP host while keeping scheme, port, and path.
  const urlMatch = /^(https?:\/\/)(\[[^\]]+\]|[^/:?#]+)(:\d+)?(.*)$/i.exec(input);
  if (urlMatch) {
    const [, scheme, hostPart, portPart = "", rest = ""] = urlMatch;
    if (hostPart.startsWith("[") && hostPart.endsWith("]")) {
      const inner = hostPart.slice(1, -1);
      if (isIpv6(inner)) {
        return `${scheme}[${maskIpLiteral(inner)}]${portPart}${rest}`;
      }
      return input;
    }
    if (isIpv4(hostPart)) {
      return `${scheme}${maskIpLiteral(hostPart)}${portPart}${rest}`;
    }
    return input;
  }

  // Bracketed IPv6 (with optional :port)
  const brMatch = /^\[([^\]]+)\](:\d+)?$/.exec(input);
  if (brMatch && isIpv6(brMatch[1])) {
    return `[${maskIpLiteral(brMatch[1])}]${brMatch[2] || ""}`;
  }

  // Bare IPv4:port
  const v4PortMatch = /^([^:]+)(:\d+)$/.exec(input);
  if (v4PortMatch && isIpv4(v4PortMatch[1])) {
    return `${maskIpLiteral(v4PortMatch[1])}${v4PortMatch[2]}`;
  }

  return maskIpLiteral(input);
}

export function formatTimeGmt8(tsSec: number): string {
  const safeMs = (Number.isFinite(tsSec) && tsSec > 0 ? Math.floor(tsSec) : Math.floor(Date.now() / 1000)) * 1000;
  const shifted = new Date(safeMs + 8 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())} ` +
    `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())} GMT+8`
  );
}

export function formatRfc3339Gmt8(tsSec: number): string {
  const safeMs = (Number.isFinite(tsSec) && tsSec > 0 ? Math.floor(tsSec) : Math.floor(Date.now() / 1000)) * 1000;
  const shifted = new Date(safeMs + 8 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}T` +
    `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}+08:00`
  );
}

function formatLatencySummary(bucket: SmokeBucket): string {
  if (bucket.median === null && bucket.avg === null) {
    return "全部超时无响应";
  }
  const parts: string[] = [];
  if (bucket.median !== null) parts.push(`中位 ${bucket.median.toFixed(1)}ms`);
  if (bucket.avg !== null) parts.push(`均值 ${bucket.avg.toFixed(1)}ms`);
  if (bucket.q && bucket.q.length >= 21) {
    parts.push(`范围 ${bucket.q[0].toFixed(1)}~${bucket.q[20].toFixed(1)}ms`);
  }
  if (bucket.stddev !== null) parts.push(`抖动 σ=${bucket.stddev.toFixed(2)}ms`);
  return parts.join(" · ") || "无有效样本";
}

function formatDurationMinutes(startSec: number, endSec: number): string {
  const diff = Math.max(0, Math.round(endSec - startSec));
  if (diff < 60) return `${diff} 秒`;
  const mins = Math.round(diff / 60);
  if (mins < 60) return `约 ${mins} 分钟`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `约 ${hours} 小时 ${rem} 分钟` : `约 ${hours} 小时`;
}

export interface AlertMessageParams {
  kind: "loss" | "recovery";
  target: SmokeTarget;
  nodeName: string;
  nodeRegion?: string;
  nodeIp?: string;
  targetNodeName?: string;
  targetHost: string;
  probeType: string;
  bucket: SmokeBucket;
  consecutiveBad: number;
  thresholdPct: number;
  cooldownMin: number;
  maskIp: boolean;
  lastAlertTs?: number;
}

export function buildAlertMessage(p: AlertMessageParams): string {
  const srcExtras: string[] = [];
  if (p.nodeRegion) srcExtras.push(p.nodeRegion);
  if (p.nodeIp) srcExtras.push(maskHostOrUrl(p.nodeIp, p.maskIp));
  const srcLine = srcExtras.length ? `${p.nodeName}（${srcExtras.join("，")}）` : p.nodeName;

  const targetExtras: string[] = [];
  if (p.target.group) targetExtras.push(`组：${p.target.group}`);
  if (p.targetNodeName) targetExtras.push(`节点：${p.targetNodeName}`);
  const targetLine = targetExtras.length ? `${p.target.name}（${targetExtras.join("，")}）` : p.target.name;

  const protoLabel = p.probeType.toUpperCase() + (p.probeType === "tcp" && p.target.port > 0 ? `:${p.target.port}` : "");
  const addrText = p.targetHost ? maskHostOrUrl(p.targetHost, p.maskIp) : "未解析";
  const lossLine = `${p.bucket.loss}/${p.bucket.pings}（${p.bucket.loss_pct.toFixed(1)}%）`;

  const lines = [
    `源节点：${srcLine}`,
    `探测目标：${targetLine}`,
    `目标地址：${addrText}（${protoLabel}）`,
  ];

  if (p.kind === "loss") {
    lines.push(`丢包情况：${lossLine}，连续 ${p.consecutiveBad} 轮 ≥ ${p.thresholdPct.toFixed(1)}%`);
    lines.push(`延迟统计：${formatLatencySummary(p.bucket)}`);
    lines.push(`告警冷却：${p.cooldownMin} 分钟`);
  } else {
    lines.push(`当前丢包：${lossLine}，已低于阈值 ${p.thresholdPct.toFixed(1)}%`);
    lines.push(`延迟统计：${formatLatencySummary(p.bucket)}`);
    if (p.lastAlertTs && p.lastAlertTs > 0) {
      lines.push(`持续时长：${formatDurationMinutes(p.lastAlertTs, p.bucket.ts)}`);
    }
  }

  lines.push(`采样时间：${formatTimeGmt8(p.bucket.ts)}`);
  return lines.join("\n");
}

function pickNodeIp(node: Client | undefined, probeType: string): string {
  if (!node) return "";
  const v6 = String(node.ipv6 || "").trim();
  const v4 = String(node.ipv4 || "").trim();
  if (probeType === "icmp6") return v6 || v4;
  return v4 || v6;
}

export interface AlertSender {
  call(method: string, params?: unknown): Promise<unknown>;
}

export async function evaluateAndSendAlert(params: {
  target: SmokeTarget;
  nodeUuid: string;
  bucket: SmokeBucket;
  config: Record<string, unknown>;
  store: SmokeStore;
  nodesMap: Record<string, Client>;
  resolveTarget: (t: SmokeTarget, nodes: Record<string, Client>) => { host: string; probeType: ProbeType } | null;
  rpc: AlertSender;
  nowSec?: number;
}): Promise<"loss" | "recovery" | "none"> {
  const { target, nodeUuid, bucket, config: cfg, store: s, nodesMap, resolveTarget, rpc } = params;
  if (cfg.alert_enabled === false) return "none";
  const threshold = Number(cfg.alert_loss_pct ?? 25);
  const cooldownMin = Math.max(1, Number(cfg.alert_cooldown_min ?? 30));
  const maskIp = cfg.alert_mask_ip !== false;
  if (!Number.isFinite(threshold) || threshold <= 0) return "none";

  const now = params.nowSec ?? Math.floor(Date.now() / 1000);
  const alerts = s.loadAlerts();
  const key = `${target.id}__${nodeUuid}`;
  const prev = alerts[key] || { consecutive_bad: 0, last_alert_ts: 0, in_alert: false };

  const sendEvent = async (kind: "loss" | "recovery", consecutiveBad: number, lastAlertTs?: number) => {
    const node = nodesMap[nodeUuid];
    const resolved = resolveTarget(target, nodesMap);
    const probeType = resolved?.probeType || target.probe_type;
    const targetNodeName =
      target.target_mode === "node" && target.target_node_uuid
        ? nodesMap[target.target_node_uuid]?.name || ""
        : "";
    const message = buildAlertMessage({
      kind,
      target,
      nodeName: node?.name || nodeUuid,
      nodeRegion: String(node?.region || "").trim(),
      nodeIp: pickNodeIp(node, probeType),
      targetNodeName,
      targetHost: resolved?.host || target.host || "",
      probeType,
      bucket,
      consecutiveBad,
      thresholdPct: threshold,
      cooldownMin,
      maskIp,
      lastAlertTs,
    });
    await rpc.call("admin:sendNotification", {
      event: {
        event: kind === "loss" ? "SmokePing 丢包告警" : "SmokePing 丢包恢复",
        message,
        emoji: kind === "loss" ? "🚨" : "✅",
        // Komari's Go RPC strictly parses event.time as RFC3339.
        time: formatRfc3339Gmt8(bucket.ts),
        clients: [{ uuid: nodeUuid }],
      },
    });
  };

  if (bucket.loss_pct >= threshold) {
    prev.consecutive_bad += 1;
    if (prev.consecutive_bad >= 2 && now - prev.last_alert_ts >= cooldownMin * 60) {
      prev.last_alert_ts = now;
      prev.in_alert = true;
      alerts[key] = prev;
      s.saveAlerts(alerts);
      await sendEvent("loss", prev.consecutive_bad);
      return "loss";
    }
    alerts[key] = prev;
    s.saveAlerts(alerts);
    return "none";
  }

  const wasInAlert = prev.in_alert;
  const lastAlertTs = prev.last_alert_ts;
  prev.in_alert = false;
  prev.consecutive_bad = 0;
  alerts[key] = prev;
  s.saveAlerts(alerts);
  if (wasInAlert) {
    await sendEvent("recovery", 0, lastAlertTs);
    return "recovery";
  }
  return "none";
}
