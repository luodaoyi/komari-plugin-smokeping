import { jsonResponse, server } from "@komari-monitor/plugin-sdk";
import { maybeSendAlert } from "../services/alerts";
import { resolveTargetForProbe } from "../services/targets";
import { fetchNodesMap, getAgentUuid, getStore, parseJsonBody } from "../utils/http";
import { buildBucketFromRtts } from "../utils/stats";

export function registerAgentRoutes(): void {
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
}
