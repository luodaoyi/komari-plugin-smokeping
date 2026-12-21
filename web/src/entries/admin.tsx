import React, { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AdaptiveCheckbox,
  AdaptiveSelect,
  AdaptiveSwitch,
  ControlButton,
  ControlLink,
  GlassEngineRoot,
  RangeSelector,
  SurfaceShell,
} from "../components/GlassShell";
import {
  deleteTarget,
  fetchAdminState,
  saveAdminSettings,
  saveAdminUiSettings,
  saveTarget,
  simulateTargetData,
} from "../shared/api";
import {
  getStoredThemeMode,
  resolveIsLight,
  setStoredThemeMode,
} from "../shared/theme";
import type {
  IpVersion,
  KomariNodeInfo,
  ProbeType,
  SmokeTargetAdmin,
  TargetMode,
  ThemeMode,
  UiStyle,
} from "../shared/types";
import "../styles/page.css";

const STYLE_OPTIONS: Array<{ value: UiStyle; label: string }> = [
  { value: "liquid-glass", label: "液态玻璃（默认）" },
  { value: "classic", label: "经典实色" },
];

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: "auto", label: "自动" },
  { value: "light", label: "亮色" },
  { value: "dark", label: "暗色" },
];

function AdminSmokePingPage() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const [isLight, setIsLight] = useState<boolean>(() => resolveIsLight(getStoredThemeMode()));
  const [defaultStyle, setDefaultStyle] = useState<UiStyle>("liquid-glass");
  const [targets, setTargets] = useState<SmokeTargetAdmin[]>([]);
  const [nodes, setNodes] = useState<KomariNodeInfo[]>([]);
  const [status, setStatus] = useState("");
  const [settingsStatus, setSettingsStatus] = useState("");

  // 全局运行参数（从原 Komari 插件弹窗迁入）
  const [cfgPublicVisible, setCfgPublicVisible] = useState(true);
  const [cfgInjectNav, setCfgInjectNav] = useState(true);
  const [cfgCompatNative, setCfgCompatNative] = useState(true);
  const [cfgDefaultStepSec, setCfgDefaultStepSec] = useState(60);
  const [cfgDefaultPings, setCfgDefaultPings] = useState(20);
  const [cfgAlertLossPct, setCfgAlertLossPct] = useState(25);
  const [cfgAlertCooldownMin, setCfgAlertCooldownMin] = useState(30);
  const [cfgAlertEnabled, setCfgAlertEnabled] = useState(true);
  const [cfgAlertMaskIp, setCfgAlertMaskIp] = useState(true);
  const [cfgDefaultNodes, setCfgDefaultNodes] = useState<string[]>([]);

  const [editId, setEditId] = useState<string>("");
  const [targetMode, setTargetMode] = useState<TargetMode>("manual");
  const [name, setName] = useState("");
  const [group, setGroup] = useState("默认分组");
  const [host, setHost] = useState("");
  const [targetNodeUuid, setTargetNodeUuid] = useState("");
  const [targetIpVer, setTargetIpVer] = useState<IpVersion>("ipv4");
  const [probeType, setProbeType] = useState<ProbeType>("icmp6");
  const [port, setPort] = useState(0);
  const [stepSec, setStepSec] = useState(60);
  const [pings, setPings] = useState(20);
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIsLight(resolveIsLight(themeMode));
    sync();
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", sync);
    return () => mq?.removeEventListener?.("change", sync);
  }, [themeMode]);

  const loadAll = useCallback(async () => {
    try {
      const st = await fetchAdminState();
      setTargets(st.targets || []);
      setNodes(st.nodes || []);
      setDefaultStyle(st.ui_settings?.default_ui_style || "liquid-glass");
      const cfg = st.config || {};
      setCfgPublicVisible(cfg.public_visible !== false);
      setCfgInjectNav(cfg.inject_nav !== false);
      setCfgCompatNative(cfg.compat_native_ping !== false);
      setCfgDefaultStepSec(Number(cfg.default_step_sec ?? 60) || 60);
      setCfgDefaultPings(Number(cfg.default_pings ?? 20) || 20);
      setCfgAlertLossPct(cfg.alert_loss_pct !== undefined ? Number(cfg.alert_loss_pct) : 25);
      setCfgAlertCooldownMin(Number(cfg.alert_cooldown_min ?? 30) || 30);
      setCfgAlertEnabled(cfg.alert_enabled !== false);
      setCfgAlertMaskIp(cfg.alert_mask_ip !== false);
      setCfgDefaultNodes(Array.isArray(cfg.default_nodes) ? cfg.default_nodes.map(String) : []);
      if (!targetNodeUuid && st.nodes?.length) setTargetNodeUuid(st.nodes[0].uuid);
      if (selectedNodes.length === 0 && st.nodes?.length) {
        setSelectedNodes(st.nodes.map((n) => n.uuid));
      }
    } catch (e: unknown) {
      setStatus(e instanceof Error ? e.message : "加载管理状态失败");
    }
  }, [targetNodeUuid, selectedNodes.length]);

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveUiStyle = async (style: UiStyle) => {
    setDefaultStyle(style);
    try {
      await saveAdminUiSettings({ default_ui_style: style });
      setStatus(`全局默认样式已更新为：${style === "liquid-glass" ? "液态玻璃 (Liquid Glass)" : "经典实色 (Classic)"}`);
    } catch (e: unknown) {
      setStatus(e instanceof Error ? e.message : "保存默认样式失败");
    }
  };

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsStatus("保存中...");
    try {
      const res = await saveAdminSettings({
        public_visible: cfgPublicVisible,
        inject_nav: cfgInjectNav,
        compat_native_ping: cfgCompatNative,
        default_step_sec: cfgDefaultStepSec,
        default_pings: cfgDefaultPings,
        alert_loss_pct: cfgAlertLossPct,
        alert_cooldown_min: cfgAlertCooldownMin,
        alert_enabled: cfgAlertEnabled,
        alert_mask_ip: cfgAlertMaskIp,
        default_nodes: cfgDefaultNodes,
      });
      const cfg = res.config || {};
      setCfgDefaultStepSec(Number(cfg.default_step_sec ?? cfgDefaultStepSec));
      setCfgDefaultPings(Number(cfg.default_pings ?? cfgDefaultPings));
      setCfgAlertLossPct(cfg.alert_loss_pct !== undefined ? Number(cfg.alert_loss_pct) : cfgAlertLossPct);
      setCfgAlertCooldownMin(Number(cfg.alert_cooldown_min ?? cfgAlertCooldownMin));
      setCfgDefaultNodes(Array.isArray(cfg.default_nodes) ? cfg.default_nodes.map(String) : cfgDefaultNodes);
      setSettingsStatus("全局参数已保存并立即生效");
    } catch (err: unknown) {
      setSettingsStatus(err instanceof Error ? err.message : "保存全局参数失败");
    }
  };

  const resetForm = () => {
    setEditId("");
    setTargetMode("manual");
    setName("");
    setGroup("默认分组");
    setHost("");
    setProbeType("icmp6");
    setPort(0);
    setStepSec(60);
    setPings(20);
  };

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("保存中...");
    try {
      await saveTarget({
        id: editId || undefined,
        name: name.trim(),
        group: group.trim() || "默认分组",
        target_mode: targetMode,
        host: targetMode === "manual" ? host.trim() : "",
        target_node_uuid: targetMode === "node" ? targetNodeUuid : "",
        target_ip_version: targetMode === "node" ? targetIpVer : "ipv4",
        probe_type: probeType,
        port,
        step_sec: stepSec,
        pings,
        node_uuids: selectedNodes,
      });
      resetForm();
      setStatus("靶点已保存");
      await loadAll();
    } catch (err: unknown) {
      setStatus(err instanceof Error ? err.message : "保存失败");
    }
  };

  const startEdit = (t: SmokeTargetAdmin) => {
    setEditId(t.id);
    setTargetMode(t.target_mode || "manual");
    setName(t.name);
    setGroup(t.group);
    setHost(t.host);
    setTargetNodeUuid(t.target_node_uuid || nodes[0]?.uuid || "");
    setTargetIpVer(t.target_ip_version || "ipv4");
    setProbeType(t.probe_type);
    setPort(t.port || 0);
    setStepSec(t.step_sec || 60);
    setPings(t.pings || 20);
    setSelectedNodes(t.node_uuids.length ? t.node_uuids : nodes.map((n) => n.uuid));
  };

  const isGlass = defaultStyle === "liquid-glass";
  const fieldCls = isGlass
    ? `w-full h-9 px-3 rounded-xl border text-xs font-medium tabular-nums outline-none transition-all ${
        isLight
          ? "bg-white/58 border-white/85 text-slate-900 placeholder:text-slate-400 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06),0_1px_0_rgba(255,255,255,0.8)] focus:bg-white/88 focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25"
          : "bg-white/[0.07] border-white/[0.15] text-zinc-100 placeholder:text-zinc-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] focus:bg-white/[0.12] focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
      }`
    : "w-full h-8 px-2.5 rounded-md border border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-text)] text-xs outline-none";
  const toggleCardCls = isGlass
    ? `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border backdrop-blur-md transition-colors ${
        isLight
          ? "bg-white/52 border-white/85 shadow-[0_2px_10px_rgba(15,23,42,0.04),inset_0_1px_0_rgba(255,255,255,0.92)]"
          : "bg-white/[0.055] border-white/[0.14] shadow-[0_4px_14px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.12)]"
      }`
    : "flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg)]";

  return (
    <div
      data-theme={isLight ? "light" : "dark"}
      style={{ colorScheme: isLight ? "light" : "dark" }}
      className={`sp-page-root ${isLight ? "sp-light" : "sp-dark"} ${isGlass ? "sp-glass-bg" : ""}`}
    >
      <GlassEngineRoot uiStyle={defaultStyle} />

      <div className="max-w-[1140px] mx-auto px-5 py-5 space-y-4">
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="px-4 py-3">
          <div className="flex items-center justify-between gap-3 flex-nowrap">
            <h1 className="m-0 text-base font-semibold flex items-center gap-2 truncate">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block shrink-0" />
              SmokePing 靶点与全局样式管理
            </h1>
            <div className="flex items-center gap-2 flex-nowrap shrink-0">
              <RangeSelector
                uiStyle={defaultStyle}
                value={themeMode}
                onChange={(next) => {
                  setStoredThemeMode(next);
                  setThemeMode(next);
                }}
                options={THEME_OPTIONS}
                ariaLabel="选择管理页主题"
              />
              <ControlLink
                uiStyle={defaultStyle}
                isLight={isLight}
                href="/api/plugin/smokeping/public.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                打开烟雾图 ↗
              </ControlLink>
            </div>
          </div>
        </SurfaceShell>

        {/* 全局默认界面样式配置卡（单一清晰分段选择器，避免与开关语义重复） */}
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="p-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-sm font-semibold">前端弹窗与展示页默认样式</div>
              <div className="text-xs text-[var(--sp-muted)] mt-0.5">
                所有访客未手动覆盖时均采用此默认样式；访客也可在页面随时选择覆盖。
              </div>
            </div>
            <RangeSelector
              uiStyle={defaultStyle}
              value={defaultStyle}
              onChange={handleSaveUiStyle}
              options={STYLE_OPTIONS}
              ariaLabel="前端默认样式"
            />
          </div>
          {status && <div className="text-xs text-sky-500 mt-2">{status}</div>}
        </SurfaceShell>

        {/* 全局运行参数与告警设置（从原生窄弹窗迁入） */}
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="p-4">
          <form onSubmit={handleSaveGlobalSettings} className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-sm font-semibold m-0">全局参数与告警设置</h2>
                <div className="text-xs text-[var(--sp-muted)] mt-0.5">
                  保存后持久化于插件存储目录并立即生效（悬浮抽屉开关刷新主站后同步）。
                </div>
              </div>
              <ControlButton uiStyle={defaultStyle} isLight={isLight} active type="submit">
                保存全局设置
              </ControlButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
              <div className={toggleCardCls}>
                <div>
                  <div className="font-medium">公开访问烟雾图</div>
                  <div className="text-[11px] text-[var(--sp-muted)] mt-0.5">访客免登录浏览</div>
                </div>
                <AdaptiveSwitch
                  uiStyle={defaultStyle}
                  isLight={isLight}
                  checked={cfgPublicVisible}
                  label=""
                  onChange={setCfgPublicVisible}
                />
              </div>

              <div className={toggleCardCls}>
                <div>
                  <div className="font-medium">主站注入悬浮抽屉</div>
                  <div className="text-[11px] text-[var(--sp-muted)] mt-0.5">关闭隐藏侧边拉手</div>
                </div>
                <AdaptiveSwitch
                  uiStyle={defaultStyle}
                  isLight={isLight}
                  checked={cfgInjectNav}
                  label=""
                  onChange={setCfgInjectNav}
                />
              </div>

              <div className={toggleCardCls}>
                <div>
                  <div className="font-medium">兼容原版 Agent</div>
                  <div className="text-[11px] text-[var(--sp-muted)] mt-0.5">降级采集原生 Ping</div>
                </div>
                <AdaptiveSwitch
                  uiStyle={defaultStyle}
                  isLight={isLight}
                  checked={cfgCompatNative}
                  label=""
                  onChange={setCfgCompatNative}
                />
              </div>

              <div className={toggleCardCls}>
                <div>
                  <div className="font-medium">启用告警通知</div>
                  <div className="text-[11px] text-[var(--sp-muted)] mt-0.5">关闭停发告警通知</div>
                </div>
                <AdaptiveSwitch
                  uiStyle={defaultStyle}
                  isLight={isLight}
                  checked={cfgAlertEnabled}
                  label=""
                  onChange={setCfgAlertEnabled}
                />
              </div>

              <div className={toggleCardCls}>
                <div>
                  <div className="font-medium">告警通知 IP 打码</div>
                  <div className="text-[11px] text-[var(--sp-muted)] mt-0.5">隐藏源/目标完整 IP</div>
                </div>
                <AdaptiveSwitch
                  uiStyle={defaultStyle}
                  isLight={isLight}
                  checked={cfgAlertMaskIp}
                  label=""
                  onChange={setCfgAlertMaskIp}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end">
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">默认探测周期（秒）</label>
                <input
                  type="number"
                  min={15}
                  max={3600}
                  value={cfgDefaultStepSec}
                  onChange={(e) => setCfgDefaultStepSec(Number(e.target.value) || 60)}
                  className={fieldCls}
                />
              </div>

              <div>
                <label className="block text-[var(--sp-muted)] mb-1">每轮连发探测包数</label>
                <input
                  type="number"
                  min={3}
                  max={50}
                  value={cfgDefaultPings}
                  onChange={(e) => setCfgDefaultPings(Number(e.target.value) || 20)}
                  className={fieldCls}
                />
              </div>

              <div>
                <label className="block text-[var(--sp-muted)] mb-1">连续丢包告警阈值（%，0 关闭）</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={cfgAlertLossPct}
                  onChange={(e) => setCfgAlertLossPct(e.target.value === "" ? 0 : Number(e.target.value))}
                  className={fieldCls}
                />
              </div>

              <div>
                <label className="block text-[var(--sp-muted)] mb-1">同一目标告警冷却（分钟）</label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={cfgAlertCooldownMin}
                  onChange={(e) => setCfgAlertCooldownMin(Number(e.target.value) || 30)}
                  className={fieldCls}
                />
              </div>
            </div>

            {nodes.length > 0 && (
              <div>
                <div className="text-xs text-[var(--sp-muted)] mb-1.5">
                  默认监控源节点（新增靶点未单独指定时使用，不勾选则默认全部节点）：
                </div>
                <div className="flex flex-wrap gap-2">
                  {nodes.map((n) => (
                    <AdaptiveCheckbox
                      key={`cfg-${n.uuid}`}
                      uiStyle={defaultStyle}
                      isLight={isLight}
                      checked={cfgDefaultNodes.includes(n.uuid)}
                      label={`${n.region} ${n.name}`.trim()}
                      onChange={(checked) =>
                        setCfgDefaultNodes((prev) =>
                          checked ? [...prev, n.uuid] : prev.filter((x) => x !== n.uuid)
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {settingsStatus && <div className="text-xs text-blue-400">{settingsStatus}</div>}
          </form>
        </SurfaceShell>

        {/* 新增/编辑靶点表单 */}
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="p-4">
          <h2 className="text-sm font-semibold m-0 mb-3">{editId ? "编辑探测靶点" : "新增探测靶点"}</h2>
          <form onSubmit={handleSaveTarget} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end">
              <AdaptiveSelect
                uiStyle={defaultStyle}
                isLight={isLight}
                label="目标类型"
                value={targetMode}
                options={[
                  { value: "manual", label: "手动地址（IP / 域名）" },
                  { value: "node", label: "选择节点（节点互测）" },
                ]}
                onChange={(v) => setTargetMode(v as TargetMode)}
              />
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">展示别名（对外不显示 IP）</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例：AWS 新加坡 IPv6"
                  className={fieldCls}
                />
              </div>
              {targetMode === "manual" ? (
                <div>
                  <label className="block text-[var(--sp-muted)] mb-1">目标主机（仅后台可见）</label>
                  <input
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    placeholder="IPv4 / IPv6 / 域名"
                    className={fieldCls}
                  />
                </div>
              ) : (
                <>
                  <AdaptiveSelect
                    uiStyle={defaultStyle}
                    isLight={isLight}
                    label="被探测节点"
                    value={targetNodeUuid}
                    options={nodes.map((n) => ({ value: n.uuid, label: n.name }))}
                    onChange={setTargetNodeUuid}
                  />
                  <AdaptiveSelect
                    uiStyle={defaultStyle}
                    isLight={isLight}
                    label="节点地址协议"
                    value={targetIpVer}
                    options={[
                      { value: "ipv4", label: "IPv4" },
                      { value: "ipv6", label: "IPv6" },
                    ]}
                    onChange={(v) => setTargetIpVer(v as IpVersion)}
                  />
                </>
              )}
              <AdaptiveSelect
                uiStyle={defaultStyle}
                isLight={isLight}
                label="探测协议"
                value={probeType}
                options={[
                  { value: "icmp6", label: "ICMPv6" },
                  { value: "icmp", label: "ICMPv4" },
                  { value: "tcp", label: "TCP" },
                  { value: "http", label: "HTTP" },
                ]}
                onChange={(v) => setProbeType(v as ProbeType)}
              />
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">分组</label>
                <input value={group} onChange={(e) => setGroup(e.target.value)} className={fieldCls} />
              </div>
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">探测周期（秒）</label>
                <input
                  type="number"
                  value={stepSec}
                  onChange={(e) => setStepSec(Number(e.target.value) || 60)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">每轮连发包数</label>
                <input
                  type="number"
                  value={pings}
                  onChange={(e) => setPings(Number(e.target.value) || 20)}
                  className={fieldCls}
                />
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--sp-muted)] mb-1.5">执行探测的监控源节点：</div>
              <div className="flex flex-wrap gap-2">
                {nodes.map((n) => (
                  <AdaptiveCheckbox
                    key={n.uuid}
                    uiStyle={defaultStyle}
                    isLight={isLight}
                    checked={selectedNodes.includes(n.uuid)}
                    label={`${n.region} ${n.name}`.trim()}
                    onChange={(checked) =>
                      setSelectedNodes((prev) =>
                        checked ? [...prev, n.uuid] : prev.filter((x) => x !== n.uuid)
                      )
                    }
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <ControlButton uiStyle={defaultStyle} isLight={isLight} active type="submit">
                {editId ? "保存修改" : "+ 添加靶点"}
              </ControlButton>
              {editId && (
                <ControlButton uiStyle={defaultStyle} isLight={isLight} onClick={resetForm}>
                  取消编辑
                </ControlButton>
              )}
            </div>
          </form>
        </SurfaceShell>

        {/* 已有靶点表格 */}
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="p-4">
          <h2 className="text-sm font-semibold m-0 mb-3">已配置探测靶点（{targets.length}）</h2>
          <div className="overflow-x-auto overflow-y-hidden lg:overflow-visible pb-1">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/40 dark:border-white/[0.12] text-left text-[var(--sp-muted)]">
                  <th className="py-2 pr-3 whitespace-nowrap">别名</th>
                  <th className="py-2 pr-3 whitespace-nowrap">目标（仅后台）</th>
                  <th className="py-2 pr-3 whitespace-nowrap">协议/频率</th>
                  <th className="py-2 pr-3 whitespace-nowrap">节点数</th>
                  <th className="py-2 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody>
                {targets.map((t) => (
                  <tr key={t.id} className="border-b border-white/25 dark:border-white/[0.08]">
                    <td className="py-2.5 pr-3 font-medium whitespace-nowrap">{t.name}</td>
                    <td
                      className="py-2.5 pr-3 font-mono text-[11px] text-[var(--sp-muted)] max-w-[260px] truncate"
                      title={t.resolved_host || t.host || "-"}
                    >
                      {t.resolved_host || t.host || "-"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px]">
                      {t.probe_type.toUpperCase()} · {t.step_sec}s × {t.pings}包
                    </td>
                    <td className="py-2.5 pr-3">{t.node_uuids.length || nodes.length}</td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <ControlButton uiStyle={defaultStyle} isLight={isLight} onClick={() => startEdit(t)}>
                          编辑
                        </ControlButton>
                        {nodes[0] && (
                          <ControlButton
                            uiStyle={defaultStyle}
                            isLight={isLight}
                            onClick={async () => {
                              const nid = t.node_uuids[0] || nodes[0].uuid;
                              await simulateTargetData(t.id, nid, 180);
                              setStatus(`已为 ${t.name} 生成 180 分钟模拟数据`);
                            }}
                          >
                            灌模拟数据
                          </ControlButton>
                        )}
                        <ControlButton
                          uiStyle={defaultStyle}
                          isLight={isLight}
                          onClick={async () => {
                            await deleteTarget(t.id);
                            await loadAll();
                          }}
                          className="!bg-red-600/85 !text-white"
                        >
                          删除
                        </ControlButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceShell>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<AdminSmokePingPage />);
