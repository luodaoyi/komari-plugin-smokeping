import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import {
  ControlButton,
  ControlLink,
  FloatingGlassPill,
  RangeSelector,
  SurfaceShell,
} from "./GlassShell";
import { GlassButton } from "./liquid-glass";
import { SmokeChartCard } from "./SmokeChartCard";

const GITHUB_REPO_URL = "https://github.com/luodaoyi/komari-plugin-smokeping";
const WIDE_KEY = "sp_drawer_wide_v1";

const DRAWER_RANGES: Array<{ value: RangeKey; label: string }> = [
  { value: "3h", label: "3h" },
  { value: "24h", label: "24h" },
  { value: "3d", label: "3d" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
];

function ChevronIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dir === "left" ? <polyline points="15 18 9 12 15 6" /> : <polyline points="9 18 15 12 9 6" />}
    </svg>
  );
}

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
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isWide, setIsWide] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WIDE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [range, setRange] = useState<RangeKey>("24h");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pairs, setPairs] = useState<PairItem[]>([]);
  const [seriesMap, setSeriesMap] = useState<Record<string, SeriesResponse>>({});
  const [kpis, setKpis] = useState({ targets: "-", med: "-", loss: "-" });
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);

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
      if (!target?.closest?.("[data-sp-canvas]")) setActiveCardId(null);
      if (menuWrapRef.current && target && !menuWrapRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setActiveCardId(null);
        setMenuOpen(false);
      }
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
    if (isOpen) loadCharts();
  }, [isOpen, loadCharts]);

  const panelWidth = useMemo(
    () => (isWide ? "min(1060px, calc(100vw - 88px))" : "min(472px, calc(100vw - 88px))"),
    [isWide]
  );

  const isGlass = uiStyle === "liquid-glass";

  return (
    <div className="fixed inset-y-0 right-0 z-[99990] flex items-center justify-end pointer-events-none">
      {isOpen && (
        <div
          className="sp-interactive pointer-events-auto relative flex flex-col mr-[44px]"
          style={{
            width: panelWidth,
            maxHeight: "calc(100vh - 44px)",
          }}
        >
          {isGlass ? (
            <GlassButton
              size="sm"
              material="clear"
              pull={false}
              onClick={() => setIsWide((v) => !v)}
              title={isWide ? "收窄侧栏" : "向左展开宽屏模式"}
              className="sp-interactive !absolute -left-[25px] top-1/2 -translate-y-1/2 !w-[24px] !h-[64px] !px-0 !rounded-l-xl !rounded-r-none z-10 shadow-md"
            >
              <ChevronIcon dir={isWide ? "right" : "left"} />
            </GlassButton>
          ) : (
            <button
              type="button"
              onClick={() => setIsWide((v) => !v)}
              title={isWide ? "收窄侧栏" : "向左展开宽屏模式"}
              className="sp-interactive absolute -left-[24px] top-1/2 -translate-y-1/2 w-[24px] h-[64px] rounded-l-md border border-r-0 border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-muted)] hover:text-[var(--sp-text)] flex items-center justify-center cursor-pointer shadow-[-4px_0_12px_rgba(0,0,0,0.18)] z-10"
            >
              <ChevronIcon dir={isWide ? "right" : "left"} />
            </button>
          )}

          <SurfaceShell
            uiStyle={uiStyle}
            isLight={isLight}
            live={false}
            className="flex flex-col w-full max-h-[calc(100vh-44px)]"
          >
            {/* 第一行：标题 + 核心操作（永远单行不折行；窄屏自动将样式/主题折叠进 ··· 菜单） */}
            <div
              className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 flex-nowrap shrink-0 ${
                isGlass ? "border-black/[0.06] dark:border-white/[0.12]" : "border-[var(--sp-border)]"
              }`}
            >
              <div className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-[var(--sp-text)] min-w-0 truncate">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block shrink-0" />
                <span className="truncate">SmokePing 监控</span>
              </div>

              <div className="flex items-center gap-1.5 flex-nowrap shrink-0" ref={menuWrapRef}>
                {isWide ? (
                  <>
                    <RangeSelector uiStyle={uiStyle} value={range} onChange={setRange} options={DRAWER_RANGES} />
                    <ControlButton
                      uiStyle={uiStyle}
                      isLight={isLight}
                      onClick={() => onCycleStyle(nextStylePref(stylePref))}
                      title="切换液态玻璃 / 经典实色样式"
                    >
                      {formatStyleLabel(stylePref, serverDefaultStyle)}
                    </ControlButton>
                    <ControlButton
                      uiStyle={uiStyle}
                      isLight={isLight}
                      onClick={() => onCycleTheme(nextThemeMode(themeMode))}
                      title="切换自动 / 亮色 / 暗色主题"
                    >
                      {formatThemeLabel(themeMode, isLight)}
                    </ControlButton>
                  </>
                ) : (
                  <div className="relative">
                    <ControlButton
                      uiStyle={uiStyle}
                      isLight={isLight}
                      onClick={() => setMenuOpen((v) => !v)}
                      title="样式与主题设置"
                    >
                      ···
                    </ControlButton>
                    {menuOpen && (
                      <div
                        className={`absolute right-0 top-9 z-30 min-w-[164px] p-2 rounded-2xl border shadow-xl backdrop-blur-xl space-y-1.5 ${
                          isLight
                            ? "bg-white/88 border-white text-neutral-900 shadow-[0_12px_32px_rgba(15,23,42,0.16)]"
                            : "bg-[#151923]/88 border-white/18 text-zinc-100 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                        }`}
                      >
                        <div className="text-[10.5px] font-medium opacity-65 px-1">外观与主题</div>
                        <button
                          type="button"
                          onClick={() => onCycleStyle(nextStylePref(stylePref))}
                          className="w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-medium flex items-center justify-between hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-0 bg-transparent text-inherit"
                        >
                          <span>样式</span>
                          <span className="opacity-80">{formatStyleLabel(stylePref, serverDefaultStyle)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onCycleTheme(nextThemeMode(themeMode))}
                          className="w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-medium flex items-center justify-between hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-0 bg-transparent text-inherit"
                        >
                          <span>主题</span>
                          <span className="opacity-80">{formatThemeLabel(themeMode, isLight)}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <ControlButton uiStyle={uiStyle} isLight={isLight} onClick={() => loadCharts()} title="刷新数据">
                  刷新
                </ControlButton>
                <ControlButton uiStyle={uiStyle} isLight={isLight} onClick={() => setIsOpen(false)} title="收起面板">
                  收起
                </ControlButton>
              </div>
            </div>

            {/* 窄屏第二行：单行时间选择器 + 当前样式/主题速览（绝不折行） */}
            {!isWide && (
              <div
                className={`px-3.5 py-1.5 border-b flex items-center justify-between gap-2 flex-nowrap shrink-0 ${
                  isGlass ? "border-black/[0.06] dark:border-white/[0.12]" : "border-[var(--sp-border)]"
                }`}
              >
                <RangeSelector uiStyle={uiStyle} value={range} onChange={setRange} options={DRAWER_RANGES} />
                <span className="text-[11px] text-[var(--sp-subtle)] font-medium whitespace-nowrap truncate">
                  {formatStyleLabel(stylePref, serverDefaultStyle)} · {formatThemeLabel(themeMode, isLight)}
                </span>
              </div>
            )}

            {/* 吸顶固定 KPI 栏 */}
            <div
              className={`px-3.5 py-2 border-b shrink-0 ${
                isGlass ? "border-black/[0.06] dark:border-white/[0.12]" : "border-[var(--sp-border)] bg-[var(--sp-surface)]/85"
              }`}
            >
              <div
                className={`grid grid-cols-3 rounded-xl overflow-hidden border ${
                  isGlass
                    ? isLight
                      ? "border-white/80 bg-white/46 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                      : "border-white/[0.16] bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    : "border-[var(--sp-border)] bg-[var(--sp-bg)]/90 rounded-[6px]"
                }`}
              >
                <div
                  className={`px-2.5 py-1.5 border-r flex flex-col gap-0.5 min-w-0 ${
                    isGlass ? "border-black/[0.06] dark:border-white/[0.10]" : "border-[var(--sp-border)]"
                  }`}
                >
                  <span className="text-[10.5px] text-[var(--sp-subtle)] font-medium whitespace-nowrap">靶点 / 链路</span>
                  <span className="text-[12.5px] font-semibold text-[var(--sp-text)] tabular-nums whitespace-nowrap truncate">
                    {kpis.targets}
                  </span>
                </div>
                <div
                  className={`px-2.5 py-1.5 border-r flex flex-col gap-0.5 min-w-0 ${
                    isGlass ? "border-black/[0.06] dark:border-white/[0.10]" : "border-[var(--sp-border)]"
                  }`}
                >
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
            <div
              data-glass-skip=""
              className={`sp-scroll p-3.5 overflow-y-auto flex-1 min-h-0 ${
                isGlass ? "bg-transparent" : "bg-[var(--sp-surface)]/75"
              }`}
            >
              {errorMsg && (
                <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-400">
                  加载失败：{errorMsg}
                </div>
              )}
              {!errorMsg && pairs.length === 0 && (
                <div className="p-6 text-center text-xs text-[var(--sp-muted)] rounded-2xl border border-white/60 dark:border-white/14 bg-white/40 dark:bg-white/[0.06]">
                  {loading ? "加载图表中..." : "暂未配置探测靶点，请进入「管理 → SmokePing 靶点管理」添加目标。"}
                </div>
              )}
              {pairs.length > 0 && (
                <div className={`grid gap-3 items-stretch ${isWide ? "grid-cols-2" : "grid-cols-1"}`}>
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
            <div
              className={`px-3.5 py-2 border-t flex items-center justify-between gap-2 text-xs text-[var(--sp-muted)] shrink-0 ${
                isGlass ? "border-black/[0.06] dark:border-white/[0.12]" : "border-[var(--sp-border)]"
              }`}
            >
              <ControlLink uiStyle={uiStyle} isLight={isLight} href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
                GitHub ↗
              </ControlLink>
              <ControlLink
                uiStyle={uiStyle}
                isLight={isLight}
                href="/api/plugin/smokeping/public.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                完整图表 ↗
              </ControlLink>
            </div>
          </SurfaceShell>
        </div>
      )}

      {/* 右侧垂直居中悬浮展开/折叠耳把：与左侧宽屏耳把镜像对称 */}
      {isOpen ? (
        <div className="sp-interactive pointer-events-auto fixed right-[19px] top-1/2 -translate-y-1/2 z-[99991]">
          <FloatingGlassPill
            uiStyle={uiStyle}
            isLight={isLight}
            onClick={() => setIsOpen(false)}
            title="收起 SmokePing 面板"
            className="!w-[24px] !h-[64px] !px-0 !rounded-r-xl !rounded-l-none border-l-0"
          >
            <ChevronIcon dir="right" />
          </FloatingGlassPill>
        </div>
      ) : (
        <div className="sp-interactive pointer-events-auto fixed right-0 top-1/2 -translate-y-1/2 z-[99991]">
          <FloatingGlassPill
            uiStyle={uiStyle}
            isLight={isLight}
            onClick={() => setIsOpen(true)}
            title="展开 SmokePing 烟雾监控"
            className="!w-[34px] !h-auto !py-3.5 !px-0 !rounded-l-2xl !rounded-r-none border-r-0"
          >
            <span className="flex flex-col items-center gap-2 leading-none">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
              <span className="text-[11px] font-semibold tracking-wide [writing-mode:vertical-rl]">
                SmokePing
              </span>
              <ChevronIcon dir="left" />
            </span>
          </FloatingGlassPill>
        </div>
      )}
    </div>
  );
}
