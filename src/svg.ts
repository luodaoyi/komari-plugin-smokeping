/**
 * 服务端 SmokePing SVG 图片渲染器
 * 可直接作为 <img src="/api/plugin/smokeping/chart.svg?..."> 图片嵌入任意页面
 */

import { SmokeBucket, computeRangeLegend } from "./stats";
import { RangeKey, SmokeTarget } from "./store";

function esc(s: string): string {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c] || c));
}

function lossColor(lossPct: number): string {
  if (lossPct <= 0.01) return "#22c55e";
  if (lossPct <= 5.5) return "#38bdf8";
  if (lossPct <= 10.5) return "#3b82f6";
  if (lossPct <= 15.5) return "#a855f7";
  if (lossPct <= 45.5) return "#f97316";
  if (lossPct < 99.5) return "#ef4444";
  return "#dc2626";
}

function fmtTimeShort(ts: number, range: RangeKey): string {
  const d = new Date(ts * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (range === "3h" || range === "30h") {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function renderSmokeSvg(opts: {
  target: SmokeTarget;
  nodeName: string;
  range: RangeKey;
  stepSec: number;
  windowSec: number;
  nowSec: number;
  buckets: SmokeBucket[];
  theme?: "dark" | "light";
}): string {
  const W = 820;
  const H = 300;
  const padL = 56;
  const padR = 20;
  const padT = 46;
  const padB = 56;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const isLight = opts.theme === "light";

  const bg = isLight ? "#f8fafc" : "#0b1220";
  const panelBorder = isLight ? "#cbd5e1" : "#1e293b";
  const grid = isLight ? "rgba(100,116,139,0.22)" : "rgba(148,163,184,0.16)";
  const textMain = isLight ? "#0f172a" : "#e2e8f0";
  const textMuted = isLight ? "#475569" : "#94a3b8";
  const smokeColor = isLight ? "15,23,42" : "203,213,225";

  const endTs = opts.nowSec;
  const startTs = endTs - opts.windowSec;
  const buckets = opts.buckets;
  const legend = computeRangeLegend(buckets);

  const highs: number[] = [];
  for (const b of buckets) {
    if (b.q && b.q.length === 21) highs.push(b.q[19], b.q[20]);
    else if (b.median !== null) highs.push(b.median);
  }
  highs.sort((a, b) => a - b);
  const p98 = highs.length ? highs[Math.min(highs.length - 1, Math.floor(highs.length * 0.98))] : 100;
  const maxVal = highs.length ? Math.max(10, Math.min(Math.max(...highs) * 1.15, p98 * 1.45)) : 100;
  const yMax = Math.ceil(maxVal / 10) * 10;

  const xOf = (ts: number) => padL + ((ts - startTs) / Math.max(1, opts.windowSec)) * plotW;
  const yOf = (val: number) => padT + plotH - (Math.min(yMax, Math.max(0, val)) / yMax) * plotH;

  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  parts.push(`<rect width="${W}" height="${H}" rx="12" fill="${bg}" stroke="${panelBorder}"/>`);

  // Header
  const title = `${opts.target.name} · ${opts.nodeName} (${opts.range})`;
  const sub = `${opts.target.probe_type.toUpperCase()} ${opts.target.host}${opts.target.port ? ":" + opts.target.port : ""} · ${opts.target.pings} pings/${opts.target.step_sec}s`;
  parts.push(`<text x="18" y="24" fill="${textMain}" font-family="system-ui,sans-serif" font-size="13" font-weight="700">${esc(title)}</text>`);
  parts.push(`<text x="${W - 18}" y="24" text-anchor="end" fill="${textMuted}" font-family="system-ui,sans-serif" font-size="11">${esc(sub)}</text>`);

  // Y grid
  for (let i = 0; i <= 4; i++) {
    const val = (yMax * i) / 4;
    const y = yOf(val).toFixed(1);
    parts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${grid}" stroke-width="1"/>`);
    parts.push(`<text x="${padL - 8}" y="${(Number(y) + 3).toFixed(1)}" text-anchor="end" fill="${textMuted}" font-family="monospace" font-size="10">${Math.round(val)}ms</text>`);
  }

  // X grid
  for (let i = 0; i <= 5; i++) {
    const ts = startTs + (opts.windowSec * i) / 5;
    const x = xOf(ts).toFixed(1);
    parts.push(`<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="${grid}" stroke-width="1"/>`);
    parts.push(`<text x="${x}" y="${padT + plotH + 15}" text-anchor="middle" fill="${textMuted}" font-family="monospace" font-size="10">${esc(fmtTimeShort(ts, opts.range))}</text>`);
  }

  if (!buckets.length) {
    parts.push(`<text x="${padL + plotW / 2}" y="${padT + plotH / 2}" text-anchor="middle" fill="${textMuted}" font-family="system-ui,sans-serif" font-size="12">暂无该时段采样数据</text>`);
  } else {
    const stepPx = Math.max(2, (opts.stepSec / opts.windowSec) * plotW);
    for (const b of buckets) {
      const x = xOf(b.ts);
      if (b.loss_pct >= 99.5) {
        parts.push(`<rect x="${(x - stepPx / 2).toFixed(1)}" y="${padT}" width="${stepPx.toFixed(1)}" height="${plotH}" fill="rgba(220,38,38,0.22)"/>`);
      }
      parts.push(`<rect x="${(x - stepPx / 2).toFixed(1)}" y="${padT}" width="${Math.max(1.5, stepPx).toFixed(1)}" height="3" fill="${lossColor(b.loss_pct)}"/>`);
    }

    const maxGap = Math.max(180, opts.stepSec * 3.5);
    // 10-band smoke shading
    for (let k = 0; k < 10; k++) {
      const alpha = (0.055 + (k / 10) * 0.045).toFixed(3);
      const loIdx = k;
      const hiIdx = 20 - k;
      let run: SmokeBucket[] = [];
      const flush = () => {
        if (run.length < 1) return;
        const pts: string[] = [];
        for (const b of run) {
          pts.push(`${xOf(b.ts).toFixed(1)},${yOf(b.q![hiIdx]).toFixed(1)}`);
        }
        for (let i = run.length - 1; i >= 0; i--) {
          const b = run[i];
          pts.push(`${xOf(b.ts).toFixed(1)},${yOf(b.q![loIdx]).toFixed(1)}`);
        }
        parts.push(`<polygon points="${pts.join(" ")}" fill="rgba(${smokeColor},${alpha})"/>`);
        run = [];
      };
      for (const b of buckets) {
        if (!b.q || b.q.length !== 21) {
          flush();
          continue;
        }
        if (run.length && b.ts - run[run.length - 1].ts > maxGap) flush();
        run.push(b);
      }
      flush();
    }

    // Median segments colored by loss
    for (let i = 1; i < buckets.length; i++) {
      const prev = buckets[i - 1];
      const cur = buckets[i];
      if (prev.median === null || cur.median === null) continue;
      if (cur.ts - prev.ts > maxGap) continue;
      parts.push(
        `<line x1="${xOf(prev.ts).toFixed(1)}" y1="${yOf(prev.median).toFixed(1)}" x2="${xOf(cur.ts).toFixed(1)}" y2="${yOf(cur.median).toFixed(1)}" stroke="${lossColor(cur.loss_pct)}" stroke-width="1.8" stroke-linecap="round"/>`
      );
    }
  }

  // Footer legend & GitHub credit
  const medAvg = legend.median_avg !== null ? `${legend.median_avg.toFixed(1)}ms` : "-";
  const medMin = legend.median_min !== null ? `${legend.median_min.toFixed(1)}ms` : "-";
  const medMax = legend.median_max !== null ? `${legend.median_max.toFixed(1)}ms` : "-";
  const lossAvg = legend.loss_avg !== null ? `${legend.loss_avg.toFixed(2)}%` : "-";
  const sdAvg = legend.stddev_avg !== null ? `${legend.stddev_avg.toFixed(2)}ms` : "-";
  const legendTxt = `median avg: ${medAvg}   min: ${medMin}   max: ${medMax}   loss avg: ${lossAvg}   stddev: ${sdAvg}`;

  parts.push(`<text x="18" y="${H - 14}" fill="${textMuted}" font-family="monospace" font-size="11">${esc(legendTxt)}</text>`);
  parts.push(`<text x="${W - 18}" y="${H - 14}" text-anchor="end" fill="${textMuted}" font-family="system-ui,sans-serif" font-size="10">github.com/luodaoyi/komari-plugin-smokeping</text>`);
  parts.push("</svg>");
  return parts.join("");
}
