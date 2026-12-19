import type { Client } from "@komari-monitor/plugin-sdk";
import { ProbeType, RangeKey, SmokeTarget } from "../storage/store";
import { getStore } from "../utils/http";

export function normalizeRange(raw?: string): RangeKey {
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

export function resolveTargetForProbe(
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

export function redactTarget(t: SmokeTarget) {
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

export function buildSummaryPayload(nodesMap: Record<string, Client>) {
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
