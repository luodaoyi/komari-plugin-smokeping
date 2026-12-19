import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  deleteTarget,
  fetchAdminState,
  saveAdminUiSettings,
  saveTarget,
} from "../shared/api";
import type {
  IpVersion,
  KomariNodeInfo,
  ProbeType,
  SmokeTargetAdmin,
  TargetMode,
  UiStyle,
} from "../shared/types";
import {
  AdaptiveCheckbox,
  AdaptiveSelect,
  ControlButton,
  ControlLink,
  RangeSelector,
  SurfaceShell,
} from "./GlassShell";

function isDialogLight(el: Element): boolean {
  try {
    const bg = getComputedStyle(el).backgroundColor;
    const m = bg && bg.match(/\d+/g);
    if (m && m.length >= 3 && (m.length < 4 || Number(m[3]) > 0)) {
      return (Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000 > 140;
    }
  } catch {
    // ignore
  }
  return false;
}

function findSmokePingConfigDialogs(): Element[] {
  if (location.pathname.indexOf("/admin") === -1 && location.hash.indexOf("/admin") === -1) {
    return [];
  }
  const res: Element[] = [];
  document.querySelectorAll("[role='dialog']").forEach((dlg) => {
    const txt = dlg.textContent || "";
    if (txt.includes("管理源") || txt.includes("添加源")) return;
    const isSp =
      txt.includes("默认监控源节点") ||
      txt.includes("每轮连发探测包数") ||
      txt.includes("Default Probe Source Nodes") ||
      txt.includes("Default Burst Pings");
    if (isSp) res.push(dlg);
  });
  return res;
}

const STYLE_OPTIONS: Array<{ value: UiStyle; label: string }> = [
  { value: "liquid-glass", label: "液态玻璃" },
  { value: "classic", label: "经典实色" },
];

function InlineAdminCard({
  light,
  uiStyle,
  onStyleChanged,
}: {
  light: boolean;
  uiStyle: UiStyle;
  onStyleChanged: (s: UiStyle) => void;
}) {
  const [targets, setTargets] = useState<SmokeTargetAdmin[]>([]);
  const [nodes, setNodes] = useState<KomariNodeInfo[]>([]);
  const [defaultUiStyle, setDefaultUiStyle] = useState<UiStyle>(uiStyle);
  const [mode, setMode] = useState<TargetMode>("manual");
  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [targetNode, setTargetNode] = useState("");
  const [ipVer, setIpVer] = useState<IpVersion>("ipv4");
  const [proto, setProto] = useState<ProbeType>("icmp6");
  const [group, setGroup] = useState("默认分组");
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    try {
      const st = await fetchAdminState();
      setTargets(st.targets || []);
      setNodes(st.nodes || []);
      setDefaultUiStyle(st.ui_settings?.default_ui_style || "liquid-glass");
      if (!targetNode && st.nodes?.length) setTargetNode(st.nodes[0].uuid);
      if (selectedNodes.length === 0 && st.nodes?.length) {
        setSelectedNodes(st.nodes.slice(0, 8).map((n) => n.uuid));
      }
    } catch {
      setStatus("加载管理状态失败");
    }
  }, [targetNode, selectedNodes.length]);

  useEffect(() => {
    load();
  }, []);

  const handleStyleChange = async (next: UiStyle) => {
    setDefaultUiStyle(next);
    try {
      await saveAdminUiSettings({ default_ui_style: next });
      onStyleChanged(next);
      setStatus(`默认样式已设为：${next === "liquid-glass" ? "液态玻璃" : "经典实色"}`);
    } catch (e: unknown) {
      setStatus(e instanceof Error ? e.message : "保存失败");
    }
  };

  const handleAdd = async () => {
    setStatus("提交中...");
    try {
      await saveTarget({
        name: name.trim(),
        target_mode: mode,
        host: mode === "manual" ? host.trim() : "",
        target_node_uuid: mode === "node" ? targetNode : "",
        target_ip_version: mode === "node" ? ipVer : "ipv4",
        probe_type: proto,
        group: group.trim() || "默认分组",
        node_uuids: selectedNodes,
      });
      setName("");
      setHost("");
      setStatus("已添加靶点");
      await load();
    } catch (e: unknown) {
      setStatus(e instanceof Error ? e.message : "添加失败");
    }
  };

  const handleDel = async (id: string) => {
    try {
      await deleteTarget(id);
      await load();
    } catch {
      // ignore
    }
  };

  const activeStyle = defaultUiStyle;
  const inputCls =
    activeStyle === "liquid-glass"
      ? `w-full px-3 py-1.5 rounded-full border text-xs outline-none backdrop-blur-sm ${
          light
            ? "bg-white/40 border-white/75 text-neutral-900 placeholder:text-neutral-500"
            : "bg-white/[0.08] border-white/15 text-zinc-100 placeholder:text-zinc-400"
        }`
      : `w-full px-2.5 py-1.5 rounded border text-xs outline-none ${
          light ? "bg-white border-zinc-300 text-zinc-900" : "bg-[#090a0d] border-[#2e323c] text-zinc-100"
        }`;

  return (
    <div
      data-theme={light ? "light" : "dark"}
      className={`mt-3 text-xs ${light ? "sp-light text-neutral-900" : "sp-dark text-zinc-100"}`}
    >
      <SurfaceShell uiStyle={activeStyle} isLight={light} clearBackdrop={false} className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <b>SmokePing 靶点与全局默认样式</b>
          <div className="flex gap-1.5">
            <ControlLink
              uiStyle={activeStyle}
              isLight={light}
              href="/api/admin/plugin/smokeping/admin.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              完整管理页 ↗
            </ControlLink>
            <ControlLink
              uiStyle={activeStyle}
              isLight={light}
              href="/api/plugin/smokeping/public.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              查看烟雾图 ↗
            </ControlLink>
          </div>
        </div>

        {/* 默认前端样式开关 */}
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border ${
            light ? "border-white/70 bg-white/25" : "border-white/15 bg-white/[0.06]"
          }`}
        >
          <span className="font-medium">前端默认样式</span>
          <RangeSelector
            uiStyle={activeStyle}
            value={defaultUiStyle}
            onChange={handleStyleChange}
            options={STYLE_OPTIONS}
            ariaLabel="前端默认样式"
          />
        </div>

        {/* 靶点列表 */}
        <div className="space-y-1.5">
          {targets.length === 0 ? (
            <div className="opacity-70">暂无探测靶点，请在下方添加。</div>
          ) : (
            targets.map((t) => (
              <div
                key={t.id}
                className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-2xl border ${
                  light ? "border-white/70 bg-white/25" : "border-white/15 bg-white/[0.06]"
                }`}
              >
                <div className="min-w-0 truncate">
                  <b>{t.name}</b>{" "}
                  <span className="opacity-75 font-mono text-[11px]">
                    ({t.resolved_host || t.host || "-"} · {t.probe_type.toUpperCase()} · {t.node_uuids.length || "全部"}节点)
                  </span>
                </div>
                <ControlButton
                  uiStyle={activeStyle}
                  isLight={light}
                  onClick={() => handleDel(t.id)}
                  className="!h-6 !px-2.5 !text-[11px] !bg-red-600/85 !text-white"
                >
                  删除
                </ControlButton>
              </div>
            ))
          )}
        </div>

        {/* 快速新增靶点 */}
        <div className="grid grid-cols-2 gap-2 items-end">
          <AdaptiveSelect
            uiStyle={activeStyle}
            isLight={light}
            label="目标类型"
            value={mode}
            options={[
              { value: "manual", label: "手动地址" },
              { value: "node", label: "选择节点" },
            ]}
            onChange={(v) => setMode(v as TargetMode)}
          />
          <div>
            <label className="block opacity-75 mb-1 text-[11px]">展示别名</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="选填（不公开IP）"
              className={inputCls}
            />
          </div>
          {mode === "manual" ? (
            <div>
              <label className="block opacity-75 mb-1 text-[11px]">探测目标</label>
              <input
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="IP / 域名（后台可见）"
                className={inputCls}
              />
            </div>
          ) : (
            <>
              <AdaptiveSelect
                uiStyle={activeStyle}
                isLight={light}
                label="被探测节点"
                value={targetNode}
                options={nodes.map((n) => ({ value: n.uuid, label: n.name }))}
                onChange={setTargetNode}
              />
              <AdaptiveSelect
                uiStyle={activeStyle}
                isLight={light}
                label="IP 协议"
                value={ipVer}
                options={[
                  { value: "ipv4", label: "IPv4" },
                  { value: "ipv6", label: "IPv6" },
                ]}
                onChange={(v) => setIpVer(v as IpVersion)}
              />
            </>
          )}
          <AdaptiveSelect
            uiStyle={activeStyle}
            isLight={light}
            label="探测协议"
            value={proto}
            options={[
              { value: "icmp6", label: "ICMPv6" },
              { value: "icmp", label: "ICMPv4" },
              { value: "tcp", label: "TCP" },
              { value: "http", label: "HTTP" },
            ]}
            onChange={(v) => setProto(v as ProbeType)}
          />
          <div>
            <label className="block opacity-75 mb-1 text-[11px]">分组名称</label>
            <input
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="分组名称"
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {nodes.slice(0, 12).map((n) => (
            <AdaptiveCheckbox
              key={n.uuid}
              uiStyle={activeStyle}
              isLight={light}
              checked={selectedNodes.includes(n.uuid)}
              label={n.name}
              onChange={(checked) =>
                setSelectedNodes((prev) =>
                  checked ? [...prev, n.uuid] : prev.filter((x) => x !== n.uuid)
                )
              }
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <ControlButton uiStyle={activeStyle} isLight={light} active onClick={handleAdd}>
            + 添加靶点
          </ControlButton>
          <span className="text-[11px] opacity-80">{status}</span>
        </div>
      </SurfaceShell>
    </div>
  );
}

export function AdminDialogHelper({
  uiStyle,
  isLight,
  onStyleChanged,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  onStyleChanged: (s: UiStyle) => void;
}) {
  const [mountEl, setMountEl] = useState<HTMLElement | null>(null);
  const [dialogLight, setDialogLight] = useState(isLight);

  useEffect(() => {
    const sync = () => {
      const dlgs = findSmokePingConfigDialogs();
      if (dlgs.length === 0) {
        setMountEl((prev) => {
          if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
          return null;
        });
        return;
      }
      const dlg = dlgs[0];
      setDialogLight(isDialogLight(dlg));
      let host = dlg.querySelector("#sp-admin-inline-host") as HTMLElement | null;
      if (!host) {
        host = document.createElement("div");
        host.id = "sp-admin-inline-host";
        host.setAttribute("data-glass-skip", "");
        const anchor = dlg.querySelector("form") || dlg.lastElementChild || dlg;
        anchor.parentNode?.insertBefore(host, anchor.nextSibling);
      }
      setMountEl(host);
    };

    sync();
    const obs = new MutationObserver(() => sync());
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  if (!mountEl) return null;
  return createPortal(
    <InlineAdminCard light={dialogLight} uiStyle={uiStyle} onStyleChanged={onStyleChanged} />,
    mountEl
  );
}
