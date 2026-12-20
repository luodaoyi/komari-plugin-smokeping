import { server } from "@komari-monitor/plugin-sdk";
import { SmokeTarget } from "../storage/store";
import { fetchNodesMap, getPluginConfig, getStore } from "../utils/http";
import type { SmokeBucket } from "../utils/stats";
import { evaluateAndSendAlert } from "./alert_core";
import { resolveTargetForProbe } from "./targets";

export { buildAlertMessage, formatRfc3339Gmt8, formatTimeGmt8, maskHostOrUrl, maskIpLiteral } from "./alert_core";

export async function maybeSendAlert(
  target: SmokeTarget,
  nodeUuid: string,
  bucketOrLossPct: SmokeBucket | number
): Promise<void> {
  try {
    const cfg = await getPluginConfig();
    const now = Math.floor(Date.now() / 1000);
    const bucket: SmokeBucket =
      typeof bucketOrLossPct === "number"
        ? {
            ts: now,
            pings: target.pings || 0,
            loss: Math.round(((target.pings || 0) * bucketOrLossPct) / 100),
            loss_pct: bucketOrLossPct,
            median: null,
            avg: null,
            stddev: null,
            q: null,
          }
        : bucketOrLossPct;
    const nodesMap = await fetchNodesMap();
    await evaluateAndSendAlert({
      target,
      nodeUuid,
      bucket,
      config: cfg,
      store: getStore(),
      nodesMap,
      resolveTarget: resolveTargetForProbe,
      rpc: server,
      nowSec: now,
    });
  } catch (err) {
    // 告警发送失败不应阻塞数据入库
    console.warn("[smokeping] sendNotification failed:", err);
  }
}
