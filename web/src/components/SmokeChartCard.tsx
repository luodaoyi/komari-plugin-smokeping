import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  createInitialChartState,
  drawSmokeCanvas,
  fmtFullTime,
  type ChartColors,
  type ChartMeta,
  type ChartState,
} from "../shared/chart-engine";
import type { SeriesRangeData, SmokeBucket, UiStyle } from "../shared/types";
import { CardShell } from "./GlassShell";

export interface SmokeChartCardProps {
  title: string;
  metaText: string;
  rangeData?: SeriesRangeData;
  serverTime: number;
  uiStyle: UiStyle;
  isLight: boolean;
  height?: number;
  activeId: string | null;
  cardId: string;
  onActivate: (id: string | null) => void;
  showMinMaxFull?: boolean;
}

function fmtMs(v: number | null | undefined): string {
  return v === null || v === undefined ? "-" : `${v.toFixed(1)} ms`;
}

export const SmokeChartCard = React.memo(function SmokeChartCard({
  title,
  metaText,
  rangeData,
  serverTime,
  uiStyle,
  isLight,
  height = 186,
  activeId,
  cardId,
  onActivate,
  showMinMaxFull = false,
}: SmokeChartCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<ChartState>(createInitialChartState(rangeData, serverTime));
  const scopeRef = useRef<{ cardId: string; spanSec: number } | null>(null);
  const metaRef = useRef<ChartMeta | null>(null);
  const rafRef = useRef<number>(0);
  const [hoverInfo, setHoverInfo] = useState<{ x: number; y: number; bucket: SmokeBucket } | null>(null);

  const isActive = activeId === cardId;

  const getColors = useCallback((): ChartColors => {
    const isGlass = uiStyle === "liquid-glass";
    if (isLight) {
      return {
        chartBg: isGlass ? "transparent" : "#ffffff",
        dotBorder: "#ffffff",
        gridColor: isGlass ? "rgba(15, 23, 42, 0.06)" : "rgba(113, 113, 122, 0.24)",
        textColor: isGlass ? "#334155" : "#52525b",
        smokeRgb: "15, 23, 42",
        subtleGrid: isGlass,
      };
    }
    return {
      chartBg: isGlass ? "transparent" : "#080a0e",
      dotBorder: "#12161f",
      gridColor: isGlass ? "rgba(255, 255, 255, 0.08)" : "rgba(148, 163, 184, 0.22)",
      textColor: isGlass ? "#cbd5e1" : "#8b8b95",
      smokeRgb: "226, 232, 240",
      subtleGrid: isGlass,
    };
  }, [isLight, uiStyle]);

  const redraw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    stateRef.current.active = isActive;
    metaRef.current = drawSmokeCanvas(cv, stateRef.current, getColors(), height);
  }, [getColors, height, isActive]);

  const scheduleRedraw = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      redraw();
    });
  }, [redraw]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    const nextSpan = rangeData?.window_sec || 0;
    const prevScope = scopeRef.current;
    const sameScope = !!prevScope && prevScope.cardId === cardId && prevScope.spanSec === nextSpan;
    const nextInit = createInitialChartState(rangeData, serverTime);

    if (!sameScope || !stateRef.current.buckets.length) {
      scopeRef.current = { cardId, spanSec: nextSpan };
      stateRef.current = nextInit;
    } else {
      const cur = stateRef.current;
      const wasZoomed =
        Math.abs(cur.viewStart - cur.fullStart) > 5 || Math.abs(cur.viewEnd - cur.fullEnd) > 5;
      cur.buckets = nextInit.buckets;
      cur.fullStart = nextInit.fullStart;
      cur.fullEnd = nextInit.fullEnd;
      cur.stepSec = nextInit.stepSec;
      if (wasZoomed) {
        const span = Math.max(300, cur.viewEnd - cur.viewStart);
        let vs = Math.max(cur.fullStart, cur.viewStart);
        let ve = Math.min(cur.fullEnd, vs + span);
        if (ve - vs < 60) {
          vs = cur.fullStart;
          ve = cur.fullEnd;
        }
        cur.viewStart = vs;
        cur.viewEnd = ve;
      } else {
        cur.viewStart = nextInit.viewStart;
        cur.viewEnd = nextInit.viewEnd;
      }
      if (cur.hoverBest) {
        const matched = nextInit.buckets.find((b) => b.ts === cur.hoverBest!.ts) || null;
        cur.hoverBest = matched;
      }
    }
    stateRef.current.active = isActive;
    redraw();
  }, [rangeData, serverTime, cardId]);

  useEffect(() => {
    if (!isActive) {
      stateRef.current.dragging = false;
      stateRef.current.hoverBest = null;
      setHoverInfo(null);
    }
    redraw();
  }, [isActive, isLight, uiStyle, redraw]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ro = new ResizeObserver(() => redraw());
    if (cv.parentElement) ro.observe(cv.parentElement);
    return () => ro.disconnect();
  }, [redraw]);

  const updateHover = useCallback(
    (clientX: number, clientY: number) => {
      const cv = canvasRef.current;
      const m = metaRef.current;
      if (!cv || !m || !m.buckets.length) return;
      const rc = cv.getBoundingClientRect();
      const x = clientX - rc.left;
      if (x < m.padL || x > m.W - m.padR) {
        if (stateRef.current.hoverBest) {
          stateRef.current.hoverBest = null;
          redraw();
        }
        setHoverInfo(null);
        return;
      }
      const targetTs = m.startTs + ((x - m.padL) / m.plotW) * m.spanSec;
      let best: SmokeBucket | null = null;
      let dist = Infinity;
      for (const b of m.buckets) {
        const d = Math.abs(b.ts - targetTs);
        if (d < dist) {
          dist = d;
          best = b;
        }
      }
      if (!best || dist > Math.max(300, m.spanSec / 38)) {
        if (stateRef.current.hoverBest) {
          stateRef.current.hoverBest = null;
          redraw();
        }
        setHoverInfo(null);
        return;
      }
      if (!stateRef.current.hoverBest || stateRef.current.hoverBest.ts !== best.ts) {
        stateRef.current.hoverBest = best;
        scheduleRedraw();
      }
      const nextX = Math.min(window.innerWidth - 235, clientX + 12);
      const nextY = Math.min(window.innerHeight - 110, clientY + 12);
      setHoverInfo((prev) => {
        if (
          prev &&
          prev.bucket.ts === best.ts &&
          Math.abs(prev.x - nextX) < 3 &&
          Math.abs(prev.y - nextY) < 3
        ) {
          return prev;
        }
        return { x: nextX, y: nextY, bucket: best };
      });
    },
    [redraw, scheduleRedraw]
  );

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const onWheel = (ev: WheelEvent) => {
      const st = stateRef.current;
      if (!isActive || !st.buckets.length) return;
      ev.preventDefault();
      const m = metaRef.current;
      if (!m) return;
      const rc = cv.getBoundingClientRect();
      const x = Math.max(m.padL, Math.min(m.W - m.padR, ev.clientX - rc.left));
      const frac = (x - m.padL) / Math.max(1, m.plotW);
      const span = st.viewEnd - st.viewStart;
      const fullSpan = st.fullEnd - st.fullStart;
      const anchor = st.viewStart + frac * span;
      const minSpan = Math.max(300, (st.stepSec || 60) * 5);
      const factor = ev.deltaY < 0 ? 0.78 : 1.28;
      const newSpan = Math.max(minSpan, Math.min(fullSpan, span * factor));
      let ns = anchor - frac * newSpan;
      let ne = ns + newSpan;
      if (ns < st.fullStart) {
        ns = st.fullStart;
        ne = ns + newSpan;
      }
      if (ne > st.fullEnd) {
        ne = st.fullEnd;
        ns = Math.max(st.fullStart, ne - newSpan);
      }
      st.viewStart = ns;
      st.viewEnd = ne;
      scheduleRedraw();
    };
    cv.addEventListener("wheel", onWheel, { passive: false });
    return () => cv.removeEventListener("wheel", onWheel);
  }, [isActive, scheduleRedraw]);

  const lg = rangeData?.legend;
  const hasData = (rangeData?.buckets?.length || 0) > 0;
  const isGlass = uiStyle === "liquid-glass";

  return (
    <CardShell uiStyle={uiStyle} isLight={isLight} active={isActive} className="sp-chart-card-item">
      <div
        className={`h-10 px-3 border-b flex items-center justify-between gap-2 shrink-0 flex-nowrap ${
          isGlass ? "border-white/45 dark:border-white/[0.10]" : "border-[var(--sp-border-soft)]"
        }`}
      >
        <div
          className="text-[12.5px] font-semibold text-[var(--sp-text)] min-w-0 flex-1 truncate"
          title={title}
        >
          {title}
        </div>
        <div
          className={`text-[10.5px] font-medium tabular-nums whitespace-nowrap shrink-0 ${
            isGlass
              ? "px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.07] text-[var(--sp-muted)]"
              : "font-mono text-[var(--sp-subtle)]"
          }`}
        >
          {metaText}
        </div>
      </div>

      <div
        className="px-3.5 py-2.5 shrink-0"
        style={{ background: isGlass ? "transparent" : isLight ? "#ffffff" : "#080a0e" }}
      >
        <canvas
          ref={canvasRef}
          data-sp-canvas={cardId}
          className="block"
          style={{
            cursor: !hasData
              ? "default"
              : !isActive
              ? "pointer"
              : stateRef.current.dragging
              ? "grabbing"
              : "grab",
          }}
          onPointerDown={(ev) => {
            const st = stateRef.current;
            if (ev.button !== 0 || !st.buckets.length) return;
            if (!isActive) {
              onActivate(cardId);
              updateHover(ev.clientX, ev.clientY);
              return;
            }
            ev.currentTarget.setPointerCapture(ev.pointerId);
            st.dragging = true;
            st.dragStartX = ev.clientX;
            st.dragOrigStart = st.viewStart;
            st.dragOrigEnd = st.viewEnd;
            redraw();
          }}
          onPointerMove={(ev) => {
            if (!isActive) return;
            const st = stateRef.current;
            const m = metaRef.current;
            if (st.dragging && ev.currentTarget.hasPointerCapture(ev.pointerId)) {
              const span = st.dragOrigEnd - st.dragOrigStart;
              const fullSpan = st.fullEnd - st.fullStart;
              const plotW = m ? m.plotW : 500;
              const dt = -((ev.clientX - st.dragStartX) / Math.max(1, plotW)) * span;
              let ns = st.dragOrigStart + dt;
              let ne = st.dragOrigEnd + dt;
              if (ns < st.fullStart) {
                ns = st.fullStart;
                ne = ns + span;
              }
              if (ne > st.fullEnd) {
                ne = st.fullEnd;
                ns = Math.max(st.fullStart, ne - span);
              }
              if (span >= fullSpan - 1) {
                ns = st.fullStart;
                ne = st.fullEnd;
              }
              st.viewStart = ns;
              st.viewEnd = ne;
              setHoverInfo(null);
              scheduleRedraw();
              return;
            }
            updateHover(ev.clientX, ev.clientY);
          }}
          onPointerUp={(ev) => {
            const st = stateRef.current;
            if (st.dragging) {
              st.dragging = false;
              try {
                ev.currentTarget.releasePointerCapture(ev.pointerId);
              } catch {
                // ignore
              }
              redraw();
            }
          }}
          onPointerCancel={(ev) => {
            const st = stateRef.current;
            if (st.dragging) {
              st.dragging = false;
              try {
                ev.currentTarget.releasePointerCapture(ev.pointerId);
              } catch {
                // ignore
              }
              redraw();
            }
          }}
          onDoubleClick={() => {
            if (!isActive) return;
            const st = stateRef.current;
            st.viewStart = st.fullStart;
            st.viewEnd = st.fullEnd;
            redraw();
          }}
          onMouseLeave={() => {
            setHoverInfo(null);
            if (stateRef.current.hoverBest) {
              stateRef.current.hoverBest = null;
              redraw();
            }
          }}
        />
      </div>

      <div
        className={`mt-auto min-h-[42px] px-3.5 py-2 border-t flex flex-wrap content-center gap-x-3 gap-y-1 text-[11px] tabular-nums text-[var(--sp-muted)] ${
          isGlass
            ? "border-slate-900/[0.06] dark:border-white/[0.07] bg-black/[0.015] dark:bg-white/[0.02]"
            : "border-[var(--sp-border-soft)] bg-[var(--sp-surface)]/80 font-mono"
        }`}
      >
        {lg ? (
          <>
            <span>
              均值 <b className="text-[var(--sp-text)]">{fmtMs(lg.median_avg)}</b>
            </span>
            {showMinMaxFull ? (
              <>
                <span>
                  最小 <b className="text-[var(--sp-text)]">{fmtMs(lg.median_min)}</b>
                </span>
                <span>
                  最大 <b className="text-[var(--sp-text)]">{fmtMs(lg.median_max)}</b>
                </span>
                <span>
                  最新 <b className="text-[var(--sp-text)]">{fmtMs(lg.median_now)}</b>
                </span>
              </>
            ) : (
              <span>
                范围{" "}
                <b className="text-[var(--sp-text)]">
                  {lg.median_min ?? "-"}~{lg.median_max ?? "-"} ms
                </b>
              </span>
            )}
            <span>
              丢包{" "}
              <b className="text-[var(--sp-text)]">
                {lg.loss_avg !== null && lg.loss_avg !== undefined ? `${lg.loss_avg.toFixed(2)}%` : "-"}
              </b>
            </span>
            <span>
              σ{" "}
              <b className="text-[var(--sp-text)]">
                {lg.stddev_avg !== null && lg.stddev_avg !== undefined ? `${lg.stddev_avg.toFixed(2)} ms` : "-"}
              </b>
            </span>
          </>
        ) : (
          <span>暂无统计</span>
        )}
        <span className="ml-auto opacity-80 whitespace-nowrap">
          {isActive ? "已激活 · 滚轮缩放 · 拖动平移 · 双击重置 · Esc退出" : "点击图表启用缩放/拖动"}
        </span>
      </div>

      {hoverInfo &&
        createPortal(
          <div
            className="fixed z-[99999] pointer-events-none px-3 py-2.5 text-[11px] leading-relaxed font-mono tabular-nums"
            style={{
              left: hoverInfo.x,
              top: hoverInfo.y,
              borderRadius: isGlass ? 16 : 6,
              background: isGlass
                ? isLight
                  ? "rgba(255,255,255,0.68)"
                  : "rgba(18,24,38,0.72)"
                : isLight
                ? "rgba(255,255,255,0.96)"
                : "rgba(17,19,24,0.96)",
              backdropFilter: isGlass ? "blur(22px) saturate(1.85)" : undefined,
              WebkitBackdropFilter: isGlass ? "blur(22px) saturate(1.85)" : undefined,
              border: isGlass
                ? isLight
                  ? "1px solid rgba(255,255,255,0.88)"
                  : "1px solid rgba(255,255,255,0.22)"
                : `1px solid ${isLight ? "#d4d4d8" : "#2c313d"}`,
              boxShadow: isGlass
                ? isLight
                  ? "0 14px 36px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.95)"
                  : "0 16px 40px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.26)"
                : "0 8px 24px rgba(0,0,0,0.22)",
              color: isLight ? "#0f172a" : "#f5f7fa",
            }}
          >
            <div>
              <b>{fmtFullTime(hoverInfo.bucket.ts)}</b>
            </div>
            <div>
              中位数: <b>{fmtMs(hoverInfo.bucket.median)}</b>
            </div>
            {hoverInfo.bucket.q && (
              <div>
                P10–P90: {hoverInfo.bucket.q[2]}~{hoverInfo.bucket.q[18]} ms · 全距 {hoverInfo.bucket.q[0]}~
                {hoverInfo.bucket.q[20]} ms
              </div>
            )}
            <div>
              丢包: {hoverInfo.bucket.loss}/{hoverInfo.bucket.pings} ({hoverInfo.bucket.loss_pct.toFixed(1)}%) · σ=
              {hoverInfo.bucket.stddev ?? "-"} ms
            </div>
          </div>,
          document.body
          )}
          </CardShell>
          );
          });
