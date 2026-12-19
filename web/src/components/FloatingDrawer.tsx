import React, { useCallback, useEffect, useMemo, useState } from "react";
import { fetchSeries, fetchSummary } from "../shared/api";
import {
  formatStyleLabel,
  formatThemeLabel,
  nextStylePref,
  nextThemeMode,
} from "../shared/theme";
import type {
  RangeKey,
  SeriesResponse,
  SmokeNodeSummary,
  SmokeTargetPublic,
  ThemeMode,
  UiStyle,
  UiStylePref,
} from "../shared/types";
import { ControlButton, RangeSelector, SurfaceShell } from "./GlassShell";
import { GlassButton } from "./liquid-glass";
import { SmokeChartCard } from "./SmokeChartCard";

const GITHUB_REPO_URL = "https://github.com/luodaoyi/komari-plugin-smokeping";
const OPEN_KEY = "sp_drawer_open_v1";
const WIDE_KEY = "sp_drawer_wide_v1";

const DRAWER_RANGES: Array<{ value: RangeKey; label: string }> = [
  { value: "3h", label: "3h" },
  { value: "24h", label: "24h" },
  { value: "3d", label: "3d" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
];

interface PairItem {
  target: SmokeTargetPublic;
  node: SmokeNodeSummary;
}

export function FloatingDrawer({
  uiStyle,
  stylePref,
  serverDefaultStyle,
  themeMode,
  isLight,
  onCycleStyle,
  onCycleTheme,
}: {
  uiStyle: UiStyle;
  stylePref: UiStylePref;
  serverDefaultStyle: UiStyle;
  themeMode: ThemeMode;
  isLight: boolean;
  onCycleStyle: (next: UiStylePref) => void;
  onCycleTheme: (next: ThemeMode) => void;
}) {
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [isWide, setIsWide] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WIDE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [range, setRange] = useState<RangeKey>("24h");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pairs, setPairs] = useState<PairItem[]>([]);
  const [seriesMap, setSeriesMap] = useState<Record<string, SeriesResponse>>({});
  const [kpis, setKpis] = useState({ targets: "-", med: "-", loss: "-" });
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(OPEN_KEY, isOpen ? "1" : "0");
    } catch {
      // ignore
    }
  }, [isOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(WIDE_KEY, isWide ? "1" : "0");
    } catch {
      // ignore
    }
  }, [isWide]);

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

  const loadCharts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const sm = await fetchSummary();
      const targets = sm.targets || [];
      const allPairs: PairItem[] = [];
      const meds: number[] = [];
      const losses: number[] = [];

      for (const t of targets) {
        for (const n of t.nodes || []) {
          allPairs.push({ target: t, node: n });
          if (n.latest?.median !== null && n.latest?.median !== undefined) meds.push(n.latest.median);
          if (n.latest?.loss_pct !== undefined) losses.push(n.latest.loss_pct);
        }
      }
      allPairs.sort((a, b) => (b.node.latest ? 1 : 0) - (a.node.latest ? 1 : 0));
      setKpis({
        targets: `${targets.length} 目标 / ${allPairs.length} 链路`,
        med: meds.length ? `${Math.min(...meds).toFixed(1)}~${Math.max(...meds).toFixed(1)} ms` : "暂无采样",
        loss: losses.length
          ? Math.max(...losses) >= 25
            ? `丢包 ${Math.max(...losses).toFixed(1)}%`
            : "正常"
          : "等待上报",
      });

      const shown = allPairs.slice(0, isWide ? 10 : 4);
      setPairs(shown);
      if (shown.length === 0) {
        setSeriesMap({});
        return;
      }

      const entries = await Promise.all(
        shown.map(async (p) => {
          const key = `${p.target.id}__${p.node.uuid}`;
          const res = await fetchSeries(p.target.id, p.node.uuid, range);
          return [key, res] as const;
        })
      );
      const nextMap: Record<string, SeriesResponse> = {};
      for (const [k, v] of entries) nextMap[k] = v;
      setSeriesMap(nextMap);
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "请求异常");
    } finally {
      setLoading(false);
    }
  }, [isWide, range]);

  useEffect(() => {
    if (isOpen) {
      loadCharts();
    }
  }, [isOpen, loadCharts]);

  const panelWidth = useMemo(
    () => (isWide ? "min(1060px, calc(100vw - 36px))" : "min(472px, calc(100vw - 36px))"),
    [isWide]
  );

  return (
    <>
      {isOpen && (
        <div
          className="sp-interactive fixed z-[99990] flex flex-col"
          style={{
            right: 18,
            bottom: 58,
            width: panelWidth,
            maxHeight: "calc(100vh - 76px)",
            transition: "width 180ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          <button
            type="button"
            onClick={() => setIsWide((v) => !v)}
            title={isWide ? "收窄侧栏" : "向左展开宽屏模式"}
            className="sp-interactive absolute -left-[22px] top-1/2 -translate-y-1/2 w-[22px] h-[56px] rounded-l-md border border-r-0 border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-muted)] hover:text-[var(--sp-text)] flex items-center justify-center text-sm font-bold cursor-pointer shadow-[-4px_0_12px_rgba(0,0,0,0.18)] z-10"
          >
            {isWide ? "›" : "‹"}
          </button>

          <SurfaceShell
            uiStyle={uiStyle}
            isLight={isLight}
            live={false}
            className="flex flex-col w-full max-h-[calc(100vh-76px)]"
          >
            {/* 顶部控制栏 */}
            <div className="px-3.5 py-2.5 border-b border-[var(--sp-border)] flex items-center justify-between gap-2 flex-wrap shrink-0">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-[var(--sp-text)]">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                <span>SmokePing 监控</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <RangeSelector uiStyle={uiStyle} value={range} onChange={setRange} options={DRAWER_RANGES} />
                <ControlButton
                  uiStyle={uiStyle}
                  onClick={() => onCycleStyle(nextStylePref(stylePref))}
                  title="切换液态玻璃 / 经典实色样式"
                >
                  {formatStyleLabel(stylePref, serverDefaultStyle)}
                </ControlButton>
                <ControlButton
                  uiStyle={uiStyle}
                  onClick={() => onCycleTheme(nextThemeMode(themeMode))}
                  title="切换自动 / 亮色 / 暗色主题"
                >
                  {formatThemeLabel(themeMode, isLight)}
                </ControlButton>
                <ControlButton uiStyle={uiStyle} onClick={() => loadCharts()} title="刷新数据">
                  {loading ? "加载..." : "刷新"}
                </ControlButton>
                <ControlButton uiStyle={uiStyle} onClick={() => setIsOpen(false)} title="收起面板">
                  收起
                </ControlButton>
              </div>
            </div>

            {/* 吸顶固定 KPI 栏 */}
            <div className="px-3.5 py-2 border-b border-[var(--sp-border)] bg-[var(--sp-surface)]/85 shrink-0">
              <div className="grid grid-cols-3 rounded-[6px] border border-[var(--sp-border)] bg-[var(--sp-bg)]/90 overflow-hidden">
                <div className="px-2.5 py-1.5 border-r border-[var(--sp-border)] flex flex-col gap-0.5 min-w-0">
                  <span className="text-[10.5px] text-[var(--sp-subtle)] font-medium whitespace-nowrap">靶点 / 链路</span>
                  <span className="text-[12.5px] font-semibold text-[var(--sp-text)] tabular-nums whitespace-nowrap truncate">
                    {kpis.targets}
                  </span>
                </div>
                <div className="px-2.5 py-1.5 border-r border-[var(--sp-border)] flex flex-col gap-0.5 min-w-0">
                  <span className="text-[10.5px] text-[var(--sp-subtle)] font-medium whitespace-nowrap">中位延迟</span>
                  <span className="text-[12.5px] font-semibold text-[var(--sp-text)] tabular-nums whitespace-nowrap truncate">
                    {kpis.med}
                  </span>
                </div>
                <div className="px-2.5 py-1.5 flex flex-col gap-0.5 min-w-0">
                  <span className="text-[10.5px] text-[var(--sp-subtle)] font-medium whitespace-nowrap">链路状态</span>
                  <span className="text-[12.5px] font-semibold text-[var(--sp-text)] tabular-nums whitespace-nowrap truncate">
                    {kpis.loss}
                  </span>
                </div>
              </div>
            </div>

            {/* 可滚动图表区 */}
            <div className="sp-scroll p-3.5 overflow-y-auto flex-1 min-h-0 bg-[var(--sp-surface)]/75">
              {errorMsg && (
                <div className="p-4 rounded-md border border-[var(--sp-border)] bg-[var(--sp-bg)] text-xs text-red-400">
                  加载失败：{errorMsg}
                </div>
              )}
              {!errorMsg && pairs.length === 0 && (
                <div className="p-6 text-center text-xs text-[var(--sp-muted)] rounded-md border border-[var(--sp-border)] bg-[var(--sp-bg)]">
                  {loading ? "加载图表中..." : "暂未配置探测靶点，请进入「管理 → SmokePing 靶点管理」添加目标。"}
                </div>
              )}
              {pairs.length > 0 && (
                <div
                  className={`grid gap-3 items-stretch ${
                    isWide ? "grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {pairs.map((p) => {
                    const key = `${p.target.id}__${p.node.uuid}`;
                    const sr = seriesMap[key];
                    const rd = sr?.ranges?.[range];
                    const fullTitle = `${p.target.name} · ${`${p.node.region || ""} ${p.node.name}`.trim()}`;
                    const modeTxt = p.node.latest?.pings === 1 ? "原生1包" : `${p.target.pings}包`;
                    const metaTxt = `${p.target.probe_type.toUpperCase()} · ${p.target.step_sec}s · ${modeTxt}`;
                    return (
                      <SmokeChartCard
                        key={key}
                        cardId={key}
                        title={fullTitle}
                        metaText={metaTxt}
                        rangeData={rd}
                        serverTime={sr?.server_time || Math.floor(Date.now() / 1000)}
                        uiStyle={uiStyle}
                        isLight={isLight}
                        height={186}
                        activeId={activeCardId}
                        onActivate={setActiveCardId}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* 底部栏 */}
            <div className="px-3.5 py-2 border-t border-[var(--sp-border)] flex items-center justify-between gap-2 text-xs text-[var(--sp-muted)] shrink-0">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--sp-muted)] hover:text-[var(--sp-text)] no-underline inline-flex items-center gap-1.5"
              >
                GitHub ↗
              </a>
              <a
                href="/api/plugin/smokeping/public.html"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-[5px] border border-[var(--sp-border)] bg-[var(--sp-surface)] text-[var(--sp-text)] hover:opacity-90 no-underline text-[11.5px] font-medium"
              >
                完整图表 ↗
              </a>
            </div>
          </SurfaceShell>
        </div>
      )}

      {/* 常驻右下角悬浮入口按钮：展开后不消失，点击即切换显隐 */}
      <div className="sp-interactive fixed z-[99991]" style={{ right: 18, bottom: 16 }}>
        {uiStyle === "liquid-glass" ? (
          <GlassButton
            size="sm"
            material="clear"
            pull={false}
            onClick={() => setIsOpen((v) => !v)}
            title="点击打开 / 隐藏 SmokePing 烟雾监控"
            className="h-8 px-3.5 text-xs font-semibold shadow-lg"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
              <span>{isOpen ? "隐藏" : "SmokePing"}</span>
            </span>
          </GlassButton>
        ) : (
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            title="点击打开 / 隐藏 SmokePing 烟雾监控"
            className="h-8 px-3 rounded-md border border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-text)] shadow-[0_2px_10px_rgba(0,0,0,0.22)] hover:bg-[var(--sp-surface)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
            <span>{isOpen ? "隐藏" : "SmokePing"}</span>
          </button>
        )}
      </div>
    </>
  );
}
