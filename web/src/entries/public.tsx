import React, { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ControlButton, GlassEngineRoot, SurfaceShell } from "../components/GlassShell";
import { SmokeChartCard } from "../components/SmokeChartCard";
import { fetchSeries, fetchSummary, fetchUiConfig } from "../shared/api";
import {
  formatStyleLabel,
  formatThemeLabel,
  getStoredStylePref,
  getStoredThemeMode,
  nextStylePref,
  nextThemeMode,
  resolveEffectiveStyle,
  resolveIsLight,
  setStoredStylePref,
  setStoredThemeMode,
} from "../shared/theme";
import type { RangeKey, SeriesResponse, SmokeTargetPublic, ThemeMode, UiStyle, UiStylePref } from "../shared/types";
import "../styles/page.css";

const RANGES: Array<{ key: RangeKey; title: string; desc: string }> = [
  { key: "3h", title: "最近 3 小时（Last 3 Hours）", desc: "1 分钟原生粒度" },
  { key: "24h", title: "最近 24 小时（Last 24 Hours）", desc: "5 分钟粒度" },
  { key: "3d", title: "最近 3 天（Last 3 Days）", desc: "30 分钟粒度" },
  { key: "7d", title: "最近 7 天（Last 7 Days）", desc: "30 分钟粒度" },
  { key: "30d", title: "最近 30 天（Last 30 Days）", desc: "2 小时粒度" },
  { key: "400d", title: "最近 400 天（400 天归档）", desc: "2 小时粒度" },
];

function PublicSmokePingPage() {
  const [serverDefaultStyle, setServerDefaultStyle] = useState<UiStyle>("liquid-glass");
  const [stylePref, setStylePref] = useState<UiStylePref>(() => getStoredStylePref());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const [isLight, setIsLight] = useState<boolean>(() => resolveIsLight(getStoredThemeMode()));
  const [targets, setTargets] = useState<SmokeTargetPublic[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>("");
  const [selectedNodeUuid, setSelectedNodeUuid] = useState<string>("");
  const [series, setSeries] = useState<SeriesResponse | null>(null);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uiStyle = resolveEffectiveStyle(stylePref, serverDefaultStyle);

  useEffect(() => {
    fetchUiConfig()
      .then((c) => {
        if (c.default_ui_style === "classic" || c.default_ui_style === "liquid-glass") {
          setServerDefaultStyle(c.default_ui_style);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const sync = () => setIsLight(resolveIsLight(themeMode));
    sync();
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", sync);
    return () => mq?.removeEventListener?.("change", sync);
  }, [themeMode]);

  useEffect(() => {
    const onPointerDown = (ev: PointerEvent) => {
      const target = ev.target as Element | null;
      if (target?.closest?.("[data-sp-canvas]")) return;
      setActiveCardId(null);
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setActiveCardId(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const sm = await fetchSummary();
      const list = sm.targets || [];
      setTargets(list);
      let tid = selectedTargetId;
      if (!tid || !list.some((x) => x.id === tid)) tid = list[0]?.id || "";
      setSelectedTargetId(tid);
      const curT = list.find((x) => x.id === tid);
      let nid = selectedNodeUuid;
      if (!curT?.nodes?.some((n) => n.uuid === nid)) nid = curT?.nodes?.[0]?.uuid || "";
      setSelectedNodeUuid(nid);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
  }, [selectedTargetId, selectedNodeUuid]);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!selectedTargetId || !selectedNodeUuid) {
      setSeries(null);
      return;
    }
    fetchSeries(selectedTargetId, selectedNodeUuid, "all")
      .then(setSeries)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "加载曲线失败"));
  }, [selectedTargetId, selectedNodeUuid]);

  const currentTarget = targets.find((t) => t.id === selectedTargetId);
  const grouped = targets.reduce<Record<string, SmokeTargetPublic[]>>((acc, t) => {
    const g = t.group || "默认分组";
    (acc[g] ||= []).push(t);
    return acc;
  }, {});

  return (
    <div
      data-theme={isLight ? "light" : "dark"}
      style={{ colorScheme: isLight ? "light" : "dark" }}
      className={`sp-page-root ${isLight ? "sp-light" : "sp-dark"} ${
        uiStyle === "liquid-glass" ? "sp-glass-bg" : ""
      }`}
    >
      <GlassEngineRoot uiStyle={uiStyle} />

      <div className="max-w-[1440px] mx-auto px-5 py-4">
        <SurfaceShell uiStyle={uiStyle} isLight={isLight} className="mb-3 px-4 py-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h1 className="m-0 text-base font-semibold tracking-tight flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                SmokePing 烟雾监控
              </h1>
              <div className="text-xs text-[var(--sp-muted)] mt-0.5">
                {currentTarget
                  ? `${currentTarget.name} · ${currentTarget.probe_type.toUpperCase()} · 步长 ${currentTarget.step_sec}s · 每轮 ${currentTarget.pings} 包`
                  : "选择左侧探测靶点查看全周期烟雾延迟分布"}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ControlButton
                uiStyle={uiStyle}
                onClick={() => {
                  const next = nextStylePref(stylePref);
                  setStoredStylePref(next);
                  setStylePref(next);
                }}
              >
                {formatStyleLabel(stylePref, serverDefaultStyle)}
              </ControlButton>
              <ControlButton
                uiStyle={uiStyle}
                onClick={() => {
                  const next = nextThemeMode(themeMode);
                  setStoredThemeMode(next);
                  setThemeMode(next);
                }}
              >
                {formatThemeLabel(themeMode, isLight)}
              </ControlButton>
              <ControlButton uiStyle={uiStyle} onClick={() => loadAll()}>
                刷新
              </ControlButton>
              <a
                href="/api/admin/plugin/smokeping/admin.html"
                className="h-7 px-2.5 rounded-[5px] border border-[var(--sp-border)] bg-[var(--sp-panel2)] text-[var(--sp-text)] text-xs font-medium inline-flex items-center no-underline"
              >
                管理配置 ↗
              </a>
            </div>
          </div>
        </SurfaceShell>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-3.5 items-start">
          {/* 左侧分组与靶点栏 */}
          <SurfaceShell uiStyle={uiStyle} isLight={isLight} className="p-3">
            <div className="text-xs font-semibold text-[var(--sp-subtle)] uppercase tracking-wider mb-2">
              探测目标
            </div>
            {Object.keys(grouped).length === 0 ? (
              <div className="text-xs text-[var(--sp-muted)] py-4 text-center">暂无靶点</div>
            ) : (
              Object.entries(grouped).map(([grp, list]) => (
                <div key={grp} className="mb-3 last:mb-0">
                  <div className="text-[11px] font-semibold text-[var(--sp-subtle)] mb-1 px-1">{grp}</div>
                  <div className="space-y-1">
                    {list.map((t) => {
                      const active = t.id === selectedTargetId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setSelectedTargetId(t.id);
                            if (t.nodes?.length && !t.nodes.some((n) => n.uuid === selectedNodeUuid)) {
                              setSelectedNodeUuid(t.nodes[0].uuid);
                            }
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-md border text-xs cursor-pointer transition-colors ${
                            active
                              ? "border-[var(--sp-accent)] bg-[var(--sp-panel2)] text-[var(--sp-text)] font-semibold"
                              : "border-transparent hover:border-[var(--sp-border)] text-[var(--sp-muted)]"
                          }`}
                        >
                          <div className="truncate">{t.name}</div>
                          <div className="text-[11px] opacity-75 font-mono mt-0.5">
                            {t.probe_type.toUpperCase()} · {t.step_sec}s × {t.pings}包
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </SurfaceShell>

          {/* 右侧节点选项卡 + 6 档全周期图 */}
          <div>
            {currentTarget && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {(currentTarget.nodes || []).map((n) => {
                  const active = n.uuid === selectedNodeUuid;
                  const med =
                    n.latest?.median !== null && n.latest?.median !== undefined
                      ? ` (${n.latest.median}ms${n.latest.pings === 1 ? " · 原生" : ""})`
                      : "";
                  return (
                    <button
                      key={n.uuid}
                      type="button"
                      onClick={() => setSelectedNodeUuid(n.uuid)}
                      className={`px-3 py-1.5 rounded-md border text-xs cursor-pointer ${
                        active
                          ? "border-[var(--sp-accent)] bg-[var(--sp-panel)] text-[var(--sp-text)] font-semibold"
                          : "border-[var(--sp-border)] bg-[var(--sp-panel2)] text-[var(--sp-muted)]"
                      }`}
                    >
                      {n.region} {n.name}
                      {med}
                    </button>
                  );
                })}
              </div>
            )}

            {error && (
              <div className="p-4 rounded-md border border-red-500/40 bg-red-500/10 text-xs text-red-400 mb-3">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 items-stretch">
              {RANGES.map((r) => {
                const rd = series?.ranges?.[r.key];
                const lg = rd?.legend;
                return (
                  <SmokeChartCard
                    key={r.key}
                    cardId={`pub_${r.key}`}
                    title={r.title}
                    metaText={`${r.desc} · 样本 ${lg?.valid_points || 0}/${lg?.points || 0}`}
                    rangeData={rd}
                    serverTime={series?.server_time || Math.floor(Date.now() / 1000)}
                    uiStyle={uiStyle}
                    isLight={isLight}
                    height={232}
                    activeId={activeCardId}
                    onActivate={setActiveCardId}
                    showMinMaxFull
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<PublicSmokePingPage />);
