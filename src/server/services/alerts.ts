import { server } from "@komari-monitor/plugin-sdk";
import { SmokeTarget } from "../storage/store";
import { fetchNodesMap, getPluginConfig, getStore } from "../utils/http";

export async function maybeSendAlert(target: SmokeTarget, nodeUuid: string, lossPct: number): Promise<void> {
  try {
    const cfg = await getPluginConfig();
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
      if (prev.in_alert && prev.consecutive_bad > 0) prev.in_alert = false;
      prev.consecutive_bad = 0;
    }
    alerts[key] = prev;
    s.saveAlerts(alerts);
  } catch {
    // 告警发送失败不应阻塞数据入库
  }
}
