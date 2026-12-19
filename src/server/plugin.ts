/**
 * Komari SmokePing 烟雾监控插件入口
 */

import { definePlugin, server } from "@komari-monitor/plugin-sdk";
import { PLUGIN_VERSION } from "./generated/widget_bundle";
import { registerAdminRoutes } from "./routes/admin";
import { registerAgentRoutes } from "./routes/agent";
import { registerPublicRoutes } from "./routes/public";
import { syncNativeFallbackOnce } from "./services/native_compat";
import { buildSummaryPayload, normalizeRange, resolveTargetForProbe } from "./services/targets";
import { fetchNodesMap, getPluginConfig, getStore } from "./utils/http";
import { computeRangeLegend } from "./utils/stats";

definePlugin({
  async load() {
    console.log("[smokeping] 插件加载，存储目录:", typeof __storageDir__ !== "undefined" ? __storageDir__ : "local");
    getStore();

    let syncInFlight = false;
    async function runNativeSync(hoursBack: number) {
      if (syncInFlight) return;
      syncInFlight = true;
      try {
        const cfg = await getPluginConfig();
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

    registerPublicRoutes();
    registerAgentRoutes();
    registerAdminRoutes(() => {
      runNativeSync(24).catch(() => {});
    });

    server.registerRPC("plugin:smokeping:summary", () => {
      return buildSummaryPayload({});
    });

    server.registerRPC("plugin:smokeping:series", (...params: unknown[]) => {
      const p = (params.length > 1 ? params[1] : params[0]) as Record<string, unknown> | undefined;
      const targetId = String(p?.target_id || "");
      const nodeUuid = String(p?.node_uuid || "");
      const range = normalizeRange(String(p?.range || "24h"));
      if (!targetId || !nodeUuid) return { ok: false, error: "target_id and node_uuid required" };
      const buckets = getStore().queryRange(targetId, nodeUuid, range);
      return { ok: true, range, legend: computeRangeLegend(buckets), buckets };
    });

    server.cron("* * * * *", () => {
      runNativeSync(1).catch(() => {});
    });

    setTimeout(() => {
      runNativeSync(24).catch(() => {});
    }, 2000);

    const injectSnippet =
      `<link rel="stylesheet" href="/api/plugin/smokeping/assets/widget.css?v=${PLUGIN_VERSION}" />\n` +
      `<script src="/api/plugin/smokeping/assets/widget.js?v=${PLUGIN_VERSION}" defer></script>`;

    try {
      const cfg = await getPluginConfig();
      if (cfg.inject_nav !== false) {
        server.injectHTML("", injectSnippet);
      }
    } catch {
      server.injectHTML("", injectSnippet);
    }
  },

  unload() {
    console.log("[smokeping] 插件卸载");
  },
});
