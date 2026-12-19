import React, { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ControlButton, ControlLink, GlassEngineRoot, RangeSelector, SurfaceShell } from "../components/GlassShell";
import {
  deleteTarget,
  fetchAdminState,
  saveAdminUiSettings,
  saveTarget,
  simulateTargetData,
} from "../shared/api";
import {
  formatThemeLabel,
  getStoredThemeMode,
  nextThemeMode,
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
  { value: "liquid-glass", label: "液态玻璃（Liquid Glass · 默认）" },
  { value: "classic", label: "经典实色（Classic）" },
];

function AdminSmokePingPage() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const [isLight, setIsLight] = useState<boolean>(() => resolveIsLight(getStoredThemeMode()));
  const [defaultStyle, setDefaultStyle] = useState<UiStyle>("liquid-glass");
  const [targets, setTargets] = useState<SmokeTargetAdmin[]>([]);
  const [nodes, setNodes] = useState<KomariNodeInfo[]>([]);
  const [status, setStatus] = useState("");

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
    ? `w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none backdrop-blur-sm ${
        isLight
          ? "bg-white/75 border-black/10 text-neutral-900"
          : "bg-white/[0.08] border-white/14 text-zinc-100"
      }`
    : "w-full px-2.5 py-1.5 rounded border border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-text)] text-xs outline-none";

  return (
    <div
      data-theme={isLight ? "light" : "dark"}
      style={{ colorScheme: isLight ? "light" : "dark" }}
      className={`sp-page-root ${isLight ? "sp-light" : "sp-dark"} ${isGlass ? "sp-glass-bg" : ""}`}
    >
      <GlassEngineRoot uiStyle={defaultStyle} />

      <div className="max-w-[1140px] mx-auto px-5 py-5 space-y-4">
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="px-4 py-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h1 className="m-0 text-base font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
              SmokePing 靶点与全局样式管理
            </h1>
            <div className="flex items-center gap-2">
              <ControlButton
                uiStyle={defaultStyle}
                isLight={isLight}
                onClick={() => {
                  const next = nextThemeMode(themeMode);
                  setStoredThemeMode(next);
                  setThemeMode(next);
                }}
              >
                {formatThemeLabel(themeMode, isLight)}
              </ControlButton>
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

        {/* 全局默认界面样式配置卡 */}
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="p-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-sm font-semibold">前端弹窗与展示页默认样式</div>
              <div className="text-xs text-[var(--sp-muted)] mt-0.5">
                所有访客未手动覆盖时均采用此默认样式；访客也可在界面顶栏实时自行切换。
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
          {status && <div className="text-xs text-blue-400 mt-2">{status}</div>}
        </SurfaceShell>

        {/* 新增/编辑靶点表单 */}
        <SurfaceShell uiStyle={defaultStyle} isLight={isLight} clearBackdrop={false} className="p-4">
          <h2 className="text-sm font-semibold m-0 mb-3">{editId ? "编辑探测靶点" : "新增探测靶点"}</h2>
          <form onSubmit={handleSaveTarget} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">目标类型</label>
                <select value={targetMode} onChange={(e) => setTargetMode(e.target.value as TargetMode)} className={fieldCls}>
                  <option value="manual">手动地址（IP / 域名）</option>
                  <option value="node">选择节点（节点互测）</option>
                </select>
              </div>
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
                  <div>
                    <label className="block text-[var(--sp-muted)] mb-1">被探测节点</label>
                    <select value={targetNodeUuid} onChange={(e) => setTargetNodeUuid(e.target.value)} className={fieldCls}>
                      {nodes.map((n) => (
                        <option key={n.uuid} value={n.uuid}>
                          {n.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[var(--sp-muted)] mb-1">节点地址协议</label>
                    <select value={targetIpVer} onChange={(e) => setTargetIpVer(e.target.value as IpVersion)} className={fieldCls}>
                      <option value="ipv4">IPv4</option>
                      <option value="ipv6">IPv6</option>
                    </select>
                  </div>
                </>
              )}
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">探测协议</label>
                <select value={probeType} onChange={(e) => setProbeType(e.target.value as ProbeType)} className={fieldCls}>
                  <option value="icmp6">ICMPv6</option>
                  <option value="icmp">ICMPv4</option>
                  <option value="tcp">TCP</option>
                  <option value="http">HTTP</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">分组</label>
                <input value={group} onChange={(e) => setGroup(e.target.value)} className={fieldCls} />
              </div>
              <div>
                <label className="block text-[var(--sp-muted)] mb-1">步长（秒）</label>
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
              <div className="flex flex-wrap gap-1.5">
                {nodes.map((n) => {
                  const checked = selectedNodes.includes(n.uuid);
                  return (
                    <label
                      key={n.uuid}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs cursor-pointer ${
                        isGlass
                          ? isLight
                            ? "border-black/10 bg-white/60"
                            : "border-white/14 bg-white/[0.06]"
                          : "border-[var(--sp-border)] bg-[var(--sp-panel2)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedNodes((prev) =>
                            e.target.checked ? [...prev, n.uuid] : prev.filter((x) => x !== n.uuid)
                          )
                        }
                      />
                      <span>
                        {n.region} {n.name}
                      </span>
                    </label>
                  );
                })}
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
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--sp-border)] text-left text-[var(--sp-muted)]">
                  <th className="py-2 pr-3">别名</th>
                  <th className="py-2 pr-3">目标（仅后台）</th>
                  <th className="py-2 pr-3">协议/频率</th>
                  <th className="py-2 pr-3">节点数</th>
                  <th className="py-2 text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {targets.map((t) => (
                  <tr key={t.id} className="border-b border-[var(--sp-border-soft)]">
                    <td className="py-2.5 pr-3 font-medium">{t.name}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--sp-muted)]">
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
                          className="!bg-red-600/85 !text-white !border-red-500/40"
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
