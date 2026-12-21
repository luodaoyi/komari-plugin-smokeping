import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchSeries, fetchSummary } from "../shared/api";
import { formatStyleLabel, formatThemeLabel } from "../shared/theme";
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
  AdaptiveSwitch,
  ControlButton,
  ControlLink,
  FloatingGlassPill,
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
  RangeSelector,
  SurfaceShell,
} from "./GlassShell";
import { SmokeChartCard } from "./SmokeChartCard";

const GITHUB_REPO_URL = "https://github.com/luodaoyi/komari-plugin-smokeping";

type DrawerViewMode = "closed" | "compact" | "wide";

const DRAWER_RANGES: Array<{ value: RangeKey; label: string }> = [
  { value: "3h", label: "3h" },
  { value: "24h", label: "24h" },
  { value: "3d", label: "3d" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
];

const STYLE_CHOICES: Array<{ value: UiStylePref; label: string }> = [
  { value: "follow", label: "跟随默认" },
  { value: "liquid-glass", label: "液态玻璃" },
  { value: "classic", label: "经典实色" },
];

const THEME_CHOICES: Array<{ value: ThemeMode; label: string }> = [
  { value: "auto", label: "自动" },
  { value: "light", label: "亮色" },
  { value: "dark", label: "暗色" },
];

type RefreshSec = "0" | "5" | "15" | "30";
const REFRESH_KEY = "sp_auto_refresh_sec_v2";
const REFRESH_CHOICES: Array<{ value: RefreshSec; label: string }> = [
  { value: "0", label: "关闭" },
  { value: "5", label: "5s" },
  { value: "15", label: "15s" },
  { value: "30", label: "30s" },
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
  onChangeStyle,
  onChangeTheme,
}: {
  uiStyle: UiStyle;
  stylePref: UiStylePref;
  serverDefaultStyle: UiStyle;
  themeMode: ThemeMode;
  isLight: boolean;
  onChangeStyle: (next: UiStylePref) => void;
  onChangeTheme: (next: ThemeMode) => void;
}) {
  // 每次刷新页面始终默认隐藏；单按钮循环：隐藏 -> 显示(窄屏) -> 展开(宽屏) -> 隐藏
  const [viewMode, setViewMode] = useState<DrawerViewMode>("closed");
  const [classicMenuOpen, setClassicMenuOpen] = useState(false);
  const [range, setRange] = useState<RangeKey>("24h");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pairs, setPairs] = useState<PairItem[]>([]);
  const [seriesMap, setSeriesMap] = useState<Record<string, SeriesResponse>>({});
  const [kpis, setKpis] = useState({ targets: "-", med: "-", loss: "-" });
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [refreshSec, setRefreshSec] = useState<RefreshSec>(() => {
    try {
      const v = localStorage.getItem(REFRESH_KEY);
      return v === "5" || v === "15" || v === "30" ? v : "0";
    } catch {
      return "0";
    }
  });
  const classicMenuRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const isOpen = viewMode !== "closed";
  const isWide = viewMode === "wide";
  const isGlass = uiStyle === "liquid-glass";

  const cycleRightButton = () => {
    setViewMode((prev) => (prev === "closed" ? "compact" : prev === "compact" ? "wide" : "closed"));
  };

  useEffect(() => {
    const onPointerDown = (ev: PointerEvent) => {
      const target = ev.target as Element | null;
      if (!target?.closest?.("[data-sp-canvas]") && !target?.closest?.("[data-sp-keep-active]")) {
        setActiveCardId(null);
      }
      if (classicMenuRef.current && target && !classicMenuRef.current.contains(target)) {
        setClassicMenuOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setActiveCardId(null);
        setClassicMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const loadCharts = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setErrorMsg(null);
    }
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

      const shown = allPairs.slice(0, 10);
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
      if (!silent) setErrorMsg(e instanceof Error ? e.message : "请求异常");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    if (isOpen) loadCharts(false);
  }, [isOpen, loadCharts]);

  useEffect(() => {
    try {
      localStorage.setItem(REFRESH_KEY, refreshSec);
    } catch {
      // ignore
    }
  }, [refreshSec]);

  useEffect(() => {
    const sec = Number(refreshSec);
    if (!isOpen || !sec) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") loadCharts(true);
    }, sec * 1000);
    return () => window.clearInterval(id);
  }, [isOpen, refreshSec, loadCharts]);

  useEffect(() => {
    const el = panelRef.current;
    if (!isOpen || !el) return;
    const onWheel = (ev: WheelEvent) => {
      const target = ev.target as Element | null;
      const sc = target?.closest?.(".sp-scroll") as HTMLElement | null;
      if (!sc) {
        ev.preventDefault();
        return;
      }
      const canUp = ev.deltaY < 0 && sc.scrollTop > 0;
      const canDown = ev.deltaY > 0 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 1;
      if (!canUp && !canDown) {
        ev.preventDefault();
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [isOpen]);

  const panelWidth = useMemo(
    () => (isWide ? "min(1160px, calc(100vw - 40px))" : "min(504px, calc(100vw - 40px))"),
    [isWide]
  );

  const renderSettingsPanelBody = () => (
    <div className="space-y-3 text-xs">
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium opacity-75">界面样式</div>
        <RangeSelector
          uiStyle={uiStyle}
          value={stylePref}
          onChange={onChangeStyle}
          options={STYLE_CHOICES}
          ariaLabel="选择界面样式"
        />
      </div>
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium opacity-75">颜色主题</div>
        <RangeSelector
          uiStyle={uiStyle}
          value={themeMode}
          onChange={onChangeTheme}
          options={THEME_CHOICES}
          ariaLabel="选择颜色主题"
        />
      </div>
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium opacity-75">自动刷新</div>
        <RangeSelector
          uiStyle={uiStyle}
          value={refreshSec}
          onChange={setRefreshSec}
          options={REFRESH_CHOICES}
          ariaLabel="自动刷新频率"
        />
      </div>
      <div className="pt-1 border-t border-white/25 dark:border-white/10 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium opacity-85">宽屏大图模式</span>
        <AdaptiveSwitch
          uiStyle={uiStyle}
          isLight={isLight}
          checked={isWide}
          onChange={(v) => setViewMode(v ? "wide" : "compact")}
        />
      </div>
    </div>
  );

  const pullTab = (
    <FloatingGlassPill
      uiStyle={uiStyle}
      isLight={isLight}
      onClick={cycleRightButton}
      title={
        viewMode === "closed"
          ? "点击显示 SmokePing 监控"
          : viewMode === "compact"
          ? "点击向左展开宽屏大图模式"
          : "点击收起隐藏 SmokePing 面板"
      }
      className="!w-[34px] !h-auto !py-3.5 !px-0 !rounded-l-2xl !rounded-r-none border-r-0 shrink-0"
    >
      <span className="flex flex-col items-center gap-2 leading-none">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
        <span className="text-[11px] font-semibold tracking-wide [writing-mode:vertical-rl]">
          SmokePing
        </span>
        <ChevronIcon dir={viewMode === "wide" ? "right" : "left"} />
      </span>
    </FloatingGlassPill>
  );

  return (
    <div className="fixed inset-y-0 right-0 z-[99990] flex items-center justify-end pointer-events-none">
      {isOpen ? (
        <div className="sp-interactive pointer-events-auto flex items-center">
          {/* 展开后手柄跟随面板左侧拉动：保持同款样式，仅切换箭头方向 */}
          {pullTab}
          <div
            ref={panelRef}
            className="relative flex flex-col"
            style={{
              width: panelWidth,
              maxHeight: "calc(100vh - 40px)",
            }}
          >
            <SurfaceShell
              uiStyle={uiStyle}
              isLight={isLight}
              live={false}
              flushRight
              className="flex flex-col w-full max-h-[calc(100vh-40px)]"
            >
            {/* 第一行：标题 + 折叠可选样式/主题菜单 + 刷新 + 收起（永远单行不折行） */}
            <div
              className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 flex-nowrap shrink-0 ${
                isGlass ? "border-white/40 dark:border-white/[0.12]" : "border-[var(--sp-border)]"
              }`}
            >
              <div className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-[var(--sp-text)] min-w-0 truncate">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block shrink-0" />
                <span className="truncate">SmokePing 监控</span>
              </div>

              <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
                {isWide && (
                  <RangeSelector uiStyle={uiStyle} value={range} onChange={setRange} options={DRAWER_RANGES} />
                )}

                {isGlass ? (
                  <GlassPopover from="top" tempo="quick">
                    <GlassPopoverTrigger
                      className={`!h-7 !px-3 !text-xs !font-medium [&>span]:!opacity-100 ${
                        isLight
                          ? "!bg-white/62 hover:!bg-white/80 !text-slate-900 !border !border-white/82"
                          : "!bg-white/[0.11] hover:!bg-white/[0.18] !text-white/95 !border !border-white/[0.20]"
                      }`}
                      title="选择样式、主题与布局"
                    >
                      <span className="relative z-10">外观 ···</span>
                    </GlassPopoverTrigger>
                    <GlassPopoverContent
                      side="bottom"
                      align="end"
                      sideOffset={8}
                      data-theme={isLight ? "light" : "dark"}
                      className={`${isLight ? "sp-light !bg-white/[0.78] !text-slate-900" : "sp-dark !bg-[#101626]/[0.82] !text-white"} !w-[288px] !p-3.5 backdrop-blur-2xl backdrop-saturate-[1.6] sp-lg-rim`}
                    >
                      <GlassPopoverTitle className="!text-xs !mb-1">外观与显示设置</GlassPopoverTitle>
                      {renderSettingsPanelBody()}
                    </GlassPopoverContent>
                  </GlassPopover>
                ) : (
                  <div className="relative" ref={classicMenuRef}>
                    <ControlButton
                      uiStyle={uiStyle}
                      isLight={isLight}
                      onClick={() => setClassicMenuOpen((v) => !v)}
                      title="选择样式、主题与布局"
                    >
                      外观 ···
                    </ControlButton>
                    {classicMenuOpen && (
                      <div className="absolute right-0 top-9 z-30 w-[264px] p-3 rounded-md border border-[var(--sp-border)] bg-[var(--sp-bg)] shadow-xl">
                        {renderSettingsPanelBody()}
                      </div>
                    )}
                  </div>
                )}

                <span data-sp-keep-active="" className="inline-flex">
                  <ControlButton
                    uiStyle={uiStyle}
                    isLight={isLight}
                    onClick={() => loadCharts(false)}
                    title={refreshSec === "0" ? "立即刷新数据" : `立即刷新（每 ${refreshSec}s 自动刷新）`}
                    className={loading ? "opacity-75" : ""}
                  >
                    刷新
                  </ControlButton>
                </span>
                <ControlButton
                  uiStyle={uiStyle}
                  isLight={isLight}
                  onClick={() => setViewMode("closed")}
                  title="收起隐藏"
                >
                  收起
                </ControlButton>
              </div>
            </div>

            {/* 窄屏第二行：单行时间选择器 + 当前状态速览 */}
            {!isWide && (
              <div
                className={`px-4 py-1.5 border-b flex items-center justify-between gap-2 flex-nowrap shrink-0 ${
                  isGlass ? "border-white/40 dark:border-white/[0.12]" : "border-[var(--sp-border)]"
                }`}
              >
                <RangeSelector uiStyle={uiStyle} value={range} onChange={setRange} options={DRAWER_RANGES} />
                <span className="text-[11px] text-[var(--sp-subtle)] font-medium whitespace-nowrap shrink-0 pr-0.5">
                  {formatStyleLabel(stylePref, serverDefaultStyle)} · {formatThemeLabel(themeMode, isLight)}
                </span>
              </div>
            )}

            {/* 吸顶固定 KPI 栏 */}
            <div
              className={`px-3.5 py-2 border-b shrink-0 ${
                isGlass ? "border-white/40 dark:border-white/[0.12]" : "border-[var(--sp-border)] bg-[var(--sp-surface)]/85"
              }`}
            >
              <div
                className={`grid grid-cols-3 rounded-2xl overflow-hidden ${
                  isGlass
                    ? "sp-lg-recessed"
                    : "border border-[var(--sp-border)] bg-[var(--sp-bg)]/90 rounded-[6px]"
                }`}
              >
                <div
                  className={`px-2.5 py-1.5 border-r flex flex-col gap-0.5 min-w-0 ${
                    isGlass ? "border-white/45 dark:border-white/[0.12]" : "border-[var(--sp-border)]"
                  }`}
                >
                  <span className="text-[10.5px] text-[var(--sp-muted)] font-medium whitespace-nowrap">靶点 / 链路</span>
                  <span className="text-[12.5px] font-semibold text-[var(--sp-text)] tabular-nums whitespace-nowrap truncate">
                    {kpis.targets}
                  </span>
                </div>
                <div
                  className={`px-2.5 py-1.5 border-r flex flex-col gap-0.5 min-w-0 ${
                    isGlass ? "border-white/45 dark:border-white/[0.12]" : "border-[var(--sp-border)]"
                  }`}
                >
                  <span className="text-[10.5px] text-[var(--sp-muted)] font-medium whitespace-nowrap">中位延迟</span>
                  <span className="text-[12.5px] font-semibold text-[var(--sp-text)] tabular-nums whitespace-nowrap truncate">
                    {kpis.med}
                  </span>
                </div>
                <div className="px-2.5 py-1.5 flex flex-col gap-0.5 min-w-0">
                  <span className="text-[10.5px] text-[var(--sp-muted)] font-medium whitespace-nowrap">链路状态</span>
                  <span className="text-[12.5px] font-semibold text-[var(--sp-text)] tabular-nums whitespace-nowrap truncate">
                    {kpis.loss}
                  </span>
                </div>
              </div>
            </div>

            {/* 可滚动图表区（Scroll Edge 柔和渐隐遮罩，模仿 iOS 26 / macOS Tahoe Scroll Edge Effect） */}
            <div
              data-glass-skip=""
              style={
                isGlass
                  ? {
                      maskImage: "linear-gradient(to bottom, transparent 0%, #000 10px, #000 calc(100% - 16px), transparent 100%)",
                      WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 10px, #000 calc(100% - 16px), transparent 100%)",
                    }
                  : undefined
              }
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
                <div className="p-6 text-center text-xs text-[var(--sp-muted)] rounded-2xl border border-white/60 dark:border-white/14 bg-white/20 dark:bg-white/[0.06]">
                  {loading ? "加载图表中..." : "暂未配置探测靶点，请进入「管理 → SmokePing 靶点管理」添加目标。"}
                </div>
              )}
              {pairs.length > 0 && (
                <div className="grid grid-cols-1 gap-3 items-stretch">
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
                        height={isWide ? 236 : 186}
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
                isGlass ? "border-white/40 dark:border-white/[0.12]" : "border-[var(--sp-border)]"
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
        </div>
      ) : (
        /* 收起状态：最右侧入口按钮，点击从右侧拉出面板 */
        <div className="sp-interactive pointer-events-auto">{pullTab}</div>
      )}
    </div>
  );
}
