import type { SeriesRangeData, SmokeBucket } from "./types";

export interface ChartColors {
  chartBg: string;
  dotBorder: string;
  gridColor: string;
  textColor: string;
  smokeRgb: string;
  subtleGrid?: boolean;
}

export interface ChartState {
  buckets: SmokeBucket[];
  stepSec: number;
  fullStart: number;
  fullEnd: number;
  viewStart: number;
  viewEnd: number;
  active: boolean;
  dragging: boolean;
  dragStartX: number;
  dragOrigStart: number;
  dragOrigEnd: number;
  hoverBest: SmokeBucket | null;
}

export interface ChartMeta {
  buckets: SmokeBucket[];
  padL: number;
  padR: number;
  plotW: number;
  W: number;
  startTs: number;
  spanSec: number;
}

export function lossColor(lossPct: number): string {
  if (lossPct <= 0.01) return "#16a34a";
  if (lossPct <= 5.5) return "#0284c7";
  if (lossPct <= 10.5) return "#2563eb";
  if (lossPct <= 15.5) return "#9333ea";
  if (lossPct <= 45.5) return "#ea580c";
  if (lossPct < 99.5) return "#dc2626";
  return "#b91c1c";
}

export function fmtAxisTime(ts: number, spanSec: number): string {
  const d = new Date(ts * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (spanSec <= 48 * 3600) {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:00`;
}

export function fmtFullTime(ts: number): string {
  const d = new Date(ts * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function createInitialChartState(rd: SeriesRangeData | undefined, serverTime: number): ChartState {
  const winSec = rd?.window_sec || 86400;
  return {
    buckets: rd?.buckets || [],
    stepSec: rd?.step_sec || 60,
    fullStart: serverTime - winSec,
    fullEnd: serverTime,
    viewStart: serverTime - winSec,
    viewEnd: serverTime,
    active: false,
    dragging: false,
    dragStartX: 0,
    dragOrigStart: serverTime - winSec,
    dragOrigEnd: serverTime,
    hoverBest: null,
  };
}

export function drawSmokeCanvas(
  cv: HTMLCanvasElement,
  st: ChartState,
  colors: ChartColors,
  height = 186
): ChartMeta | null {
  const wrap = cv.parentElement;
  const availW = wrap ? wrap.clientWidth - 28 : 560;
  const W = Math.max(260, Math.floor(availW));
  const H = height;
  const dpr = window.devicePixelRatio || 1;

  cv.style.width = `${W}px`;
  cv.style.height = `${H}px`;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);

  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (colors.chartBg === "transparent") {
    ctx.clearRect(0, 0, W, H);
  } else {
    ctx.fillStyle = colors.chartBg;
    ctx.fillRect(0, 0, W, H);
  }

  const padL = 48;
  const padR = 16;
  const padT = 12;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const startTs = st.viewStart;
  const endTs = st.viewEnd;
  const spanSec = Math.max(60, endTs - startTs);
  const buckets = st.buckets;

  if (!buckets.length) {
    ctx.strokeStyle = colors.gridColor;
    ctx.strokeRect(padL + 0.5, padT + 0.5, plotW, plotH);
    ctx.fillStyle = colors.textColor;
    ctx.font = "500 12px Inter, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("暂无采样数据，等待节点上报", Math.round(padL + plotW / 2), Math.round(padT + plotH / 2 + 4));
    return null;
  }

  const stepSec = st.stepSec || 60;
  const vis = buckets.filter((bk) => bk.ts >= startTs - stepSec && bk.ts <= endTs + stepSec);
  const srcList = vis.length ? vis : buckets;

  const lows: number[] = [];
  const highs: number[] = [];
  for (const b of srcList) {
    if (b.q && b.q.length === 21) {
      lows.push(b.q[0]);
      highs.push(b.q[19], b.q[20]);
    } else if (b.median !== null) {
      lows.push(b.median);
      highs.push(b.median);
    }
  }
  highs.sort((a, b) => a - b);
  lows.sort((a, b) => a - b);
  const p98 = highs.length ? highs[Math.min(highs.length - 1, Math.floor(highs.length * 0.98))] : 100;
  const rawMax = highs.length ? Math.min(Math.max(...highs) * 1.12, p98 * 1.45) : 100;
  const rawMin = lows.length ? lows[0] : 0;
  const isZoomed = st.viewEnd - st.viewStart < st.fullEnd - st.fullStart - 2;
  let yMin = 0;
  if (isZoomed && lows.length && rawMax > rawMin && st.viewEnd - st.viewStart < (st.fullEnd - st.fullStart) * 0.65) {
    const padRange = Math.max(2, (rawMax - rawMin) * 0.15);
    yMin = Math.max(0, Math.floor((rawMin - padRange) / 5) * 5);
  }
  const yMax = Math.max(yMin + 10, Math.ceil(rawMax / 5) * 5);
  const ySpan = Math.max(1, yMax - yMin);

  const xOf = (ts: number) => padL + ((ts - startTs) / spanSec) * plotW;
  const yOf = (v: number) => padT + plotH - ((Math.min(yMax, Math.max(yMin, v)) - yMin) / ySpan) * plotH;

  ctx.strokeStyle = colors.gridColor;
  ctx.lineWidth = 1;
  ctx.fillStyle = colors.textColor;
  ctx.font = "500 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  ctx.textAlign = "right";
  if (colors.subtleGrid) ctx.setLineDash([2, 3]);
  for (let g = 0; g <= 3; g++) {
    const val = yMin + (ySpan * g) / 3;
    const y = Math.floor(yOf(val)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(val)}ms`, padL - 6, y + 4);
  }

  const xTicks = plotW >= 820 ? 8 : plotW >= 540 ? 6 : 4;
  for (let xt = 0; xt <= xTicks; xt++) {
    const ts = startTs + (spanSec * xt) / xTicks;
    const x = Math.floor(xOf(ts)) + 0.5;
    if (!colors.subtleGrid || (xt > 0 && xt < xTicks)) {
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
    }
    ctx.textAlign = xt === 0 ? "left" : xt === xTicks ? "right" : "center";
    ctx.fillText(fmtAxisTime(ts, spanSec), x, H - 6);
  }
  ctx.setLineDash([]);

  ctx.save();
  ctx.beginPath();
  ctx.rect(padL, padT, plotW, plotH);
  ctx.clip();

  const stepPx = Math.max(2, (stepSec / spanSec) * plotW);
  for (const bk of vis) {
    if (bk.loss_pct >= 99.5) {
      ctx.fillStyle = "rgba(220,38,38,0.22)";
      ctx.fillRect(xOf(bk.ts) - stepPx / 2, padT, stepPx, plotH);
    }
  }

  const maxGap = Math.max(180, stepSec * 3.5);
  for (let band = 0; band < 10; band++) {
    ctx.fillStyle = `rgba(${colors.smokeRgb},${(0.07 + (band / 10) * 0.065).toFixed(3)})`;
    let run: SmokeBucket[] = [];
    const flush = () => {
      if (!run.length) return;
      ctx.beginPath();
      for (let j = 0; j < run.length; j++) {
        const xx = xOf(run[j].ts);
        const yy = yOf(run[j].q![20 - band]);
        if (j === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      for (let j = run.length - 1; j >= 0; j--) {
        ctx.lineTo(xOf(run[j].ts), yOf(run[j].q![band]));
      }
      ctx.closePath();
      ctx.fill();
      run = [];
    };
    for (const b of vis) {
      if (!b.q || b.q.length !== 21) {
        flush();
        continue;
      }
      if (run.length && b.ts - run[run.length - 1].ts > maxGap) flush();
      run.push(b);
    }
    flush();
  }

  for (let i = 1; i < vis.length; i++) {
    const prev = vis[i - 1];
    const cur = vis[i];
    if (prev.median === null || cur.median === null) continue;
    if (cur.ts - prev.ts > maxGap) continue;
    ctx.strokeStyle = lossColor(cur.loss_pct);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(xOf(prev.ts), yOf(prev.median));
    ctx.lineTo(xOf(cur.ts), yOf(cur.median));
    ctx.stroke();
  }

  for (let i = 0; i < vis.length; i++) {
    const cur = vis[i];
    if (cur.median === null) continue;
    const prevOk = i > 0 && vis[i - 1].median !== null && cur.ts - vis[i - 1].ts <= maxGap;
    const nextOk = i + 1 < vis.length && vis[i + 1].median !== null && vis[i + 1].ts - cur.ts <= maxGap;
    if (!prevOk && !nextOk) {
      ctx.fillStyle = lossColor(cur.loss_pct);
      ctx.beginPath();
      ctx.arc(xOf(cur.ts), yOf(cur.median), 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (st.hoverBest) {
    const hx = Math.floor(xOf(st.hoverBest.ts)) + 0.5;
    ctx.strokeStyle = `rgba(${colors.smokeRgb},0.45)`;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx, padT);
    ctx.lineTo(hx, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    if (st.hoverBest.median !== null) {
      const hy = yOf(st.hoverBest.median);
      ctx.fillStyle = lossColor(st.hoverBest.loss_pct);
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colors.dotBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  ctx.restore();
  return { buckets: vis, padL, padR, plotW, W, startTs, spanSec };
}
