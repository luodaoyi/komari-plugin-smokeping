/**
 * 原版 Komari Agent 降级兼容引擎
 */

import type { Client } from "@komari-monitor/plugin-sdk";
import { buildBucketFromRtts } from "../utils/stats";
import { ProbeType, SmokeStore, SmokeTarget } from "../storage/store";

export interface NativePingTask {
  id: number;
  name: string;
  target: string;
  type: "icmp" | "tcp" | "http";
  interval: number;
  clients?: string[];
  default_on?: boolean;
  weight?: number;
}

export interface NativePingRecord {
  task_id: number;
  time: string;
  value: number;
  client: string;
}

export interface RpcCaller {
  call<T = unknown>(method: string, ...params: unknown[]): Promise<T>;
}

export function isIpv6Literal(host: string): boolean {
  const clean = host.trim().replace(/^\[|\]$/g, "");
  return clean.includes(":") && /^[0-9a-fA-F:]+$/.test(clean);
}

export function toNativePingSpec(
  host: string,
  probeType: ProbeType,
  port: number
): { type: "icmp" | "tcp" | "http"; target: string } {
  const h = host.trim();
  if (probeType === "http") {
    return { type: "http", target: /^https?:\/\//i.test(h) ? h : `http://${h}` };
  }
  if (probeType === "tcp") {
    const clean = h.replace(/^\[|\]$/g, "");
    if (isIpv6Literal(clean)) {
      return { type: "tcp", target: port > 0 ? `[${clean}]:${port}` : `[${clean}]:80` };
    }
    if (port > 0 && !h.includes(":")) {
      return { type: "tcp", target: `${h}:${port}` };
    }
    return { type: "tcp", target: h.includes(":") ? h : `${h}:80` };
  }
  const bare = h.replace(/^\[|\]$/g, "");
  return {
    type: "icmp",
    target: isIpv6Literal(bare) ? `[${bare}]` : bare,
  };
}

export function normalizeNativeTargetKey(type: string, target: string): string {
  const t = String(type || "icmp").toLowerCase();
  const raw = String(target || "").trim().toLowerCase();
  if (t === "icmp") return `icmp:${raw.replace(/^\[|\]$/g, "")}`;
  return `${t}:${raw}`;
}

export function parseIsoTimeSec(iso: string): number {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.floor(ms / 1000);
}

export async function syncNativeFallbackOnce(params: {
  rpc: RpcCaller;
  store: SmokeStore;
  nodesMap: Record<string, Client>;
  resolveTarget: (t: SmokeTarget, nodes: Record<string, Client>) => { host: string; probeType: ProbeType } | null;
  hoursBack: number;
  nowSec?: number;
}): Promise<{ syncedTasks: number; ingestedBuckets: number }> {
  const { rpc, store, nodesMap, resolveTarget, hoursBack } = params;
  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
  const targets = store.getTargets().filter((t) => t.enabled);
  if (targets.length === 0) return { syncedTasks: 0, ingestedBuckets: 0 };

  let allTasks: NativePingTask[] = [];
  try {
    const res = await rpc.call<NativePingTask[]>("admin:getAllPingTasks");
    if (Array.isArray(res)) allTasks = res;
  } catch {
    return { syncedTasks: 0, ingestedBuckets: 0 };
  }

  const allNodeUuids = Object.keys(nodesMap);
  let syncedTasks = 0;
  let ingestedBuckets = 0;
  let targetsChanged = false;
  const allTargets = store.getTargets();

  for (const t of allTargets) {
    if (!t.enabled) continue;
    const resolved = resolveTarget(t, nodesMap);
    if (!resolved) continue;

    const spec = toNativePingSpec(resolved.host, resolved.probeType, t.port);
    const wantKey = normalizeNativeTargetKey(spec.type, spec.target);
    const desiredClients = t.node_uuids.length > 0 ? t.node_uuids : allNodeUuids;

    let matched = t.native_task_id ? allTasks.find((x) => x.id === t.native_task_id) : undefined;
    if (!matched) {
      matched = allTasks.find((x) => normalizeNativeTargetKey(x.type, x.target) === wantKey);
    }

    if (matched) {
      if (t.native_task_id !== matched.id) {
        t.native_task_id = matched.id;
        targetsChanged = true;
      }
      const curClients = Array.isArray(matched.clients) ? matched.clients : [];
      const missing = desiredClients.filter((u) => !curClients.includes(u));
      if (missing.length > 0 || (t.native_owned && (matched.target !== spec.target || matched.type !== spec.type))) {
        const merged = Array.from(new Set([...curClients, ...desiredClients]));
        try {
          await rpc.call("admin:editPingTask", {
            tasks: [
              {
                ...matched,
                target: t.native_owned ? spec.target : matched.target,
                type: t.native_owned ? spec.type : matched.type,
                clients: merged,
              },
            ],
          });
          matched.clients = merged;
        } catch {
          // ignore task update error
        }
      }
    } else if (desiredClients.length > 0) {
      try {
        const created = await rpc.call<{ task_id: number }>("admin:addPingTask", {
          name: `[SP] ${t.name}`.slice(0, 64),
          target: spec.target,
          type: spec.type,
          interval: Math.max(10, Math.min(3600, t.step_sec || 60)),
          clients: desiredClients,
          default_on: false,
        });
        if (created && typeof created.task_id === "number") {
          t.native_task_id = created.task_id;
          t.native_owned = true;
          targetsChanged = true;
          matched = {
            id: created.task_id,
            name: `[SP] ${t.name}`,
            target: spec.target,
            type: spec.type,
            interval: Math.max(10, Math.min(3600, t.step_sec || 60)),
            clients: desiredClients,
            default_on: false,
          };
          allTasks.push(matched);
        }
      } catch {
        // ignore creation error
      }
    }

    if (!matched) continue;
    syncedTasks += 1;

    const fallbackClients = new Set<string>();
    const staleThreshold = Math.max(180, (t.step_sec || 60) * 3);
    for (const u of desiredClients) {
      const latest = store.getLatestBucket(t.id, u);
      if (!latest || latest.pings <= 1 || nowSec - latest.ts > staleThreshold || hoursBack > 2) {
        fallbackClients.add(u);
      }
    }
    if (fallbackClients.size === 0) continue;

    let records: NativePingRecord[] = [];
    try {
      const recResp = await rpc.call<{ records?: NativePingRecord[] }>("public:getPingRecords", {
        task_id: String(matched.id),
        hours: String(hoursBack),
        max_count: hoursBack > 2 ? 20000 : 2000,
      });
      if (recResp && Array.isArray(recResp.records)) records = recResp.records;
    } catch {
      continue;
    }

    const grouped = new Map<string, Map<number, number[]>>();
    for (const r of records) {
      if (!r || !fallbackClients.has(r.client)) continue;
      const ts = parseIsoTimeSec(r.time);
      if (!ts) continue;
      const ts1m = Math.floor(ts / 60) * 60;
      let byTs = grouped.get(r.client);
      if (!byTs) {
        byTs = new Map<number, number[]>();
        grouped.set(r.client, byTs);
      }
      const arr = byTs.get(ts1m) || [];
      arr.push(Number(r.value));
      byTs.set(ts1m, arr);
    }

    for (const [clientUuid, byTs] of grouped.entries()) {
      let dirty = false;
      const sortedTs = Array.from(byTs.keys()).sort((a, b) => a - b);
      for (const ts1m of sortedTs) {
        const vals = byTs.get(ts1m)!;
        const okRtts = vals.filter((v) => Number.isFinite(v) && v >= 0);
        const loss = vals.length - okRtts.length;
        const bucket = buildBucketFromRtts(ts1m, okRtts, vals.length, loss);
        if (store.ingestNativeBucket(t.id, clientUuid, bucket, false)) {
          dirty = true;
          ingestedBuckets += 1;
        }
      }
      if (dirty) store.flushSeries(t.id, clientUuid);
    }
  }

  if (targetsChanged) store.saveTargets(allTargets);
  return { syncedTasks, ingestedBuckets };
}
