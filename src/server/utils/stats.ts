/**
 * SmokePing 统计计算模块
 *
 * 将一轮（默认 20 个包）原始 RTT 数组计算成 SmokePing 标准的：
 * - median（中位线）
 * - 21 阶分位数包络线（[min, p5, p10, ..., p50, ..., p95, max]）用于绘制多层烟雾阴影
 * - loss_count / loss_pct / pings
 * - avg / stddev
 */

export const QUANTILE_PCTS = [
  0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50,
  55, 60, 65, 70, 75, 80, 85, 90, 95, 100,
] as const;

export interface SmokeBucket {
  ts: number;
  pings: number;
  loss: number;
  loss_pct: number;
  median: number | null;
  avg: number | null;
  stddev: number | null;
  q: number[] | null;
}

export interface RangeLegend {
  points: number;
  valid_points: number;
  median_avg: number | null;
  median_max: number | null;
  median_min: number | null;
  median_now: number | null;
  loss_avg: number | null;
  loss_max: number | null;
  loss_now: number | null;
  stddev_avg: number | null;
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function percentileSorted(sorted: number[], pct: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * (pct / 100);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

export function buildBucketFromRtts(
  tsSec: number,
  rawRtts: Array<number | null | undefined>,
  declaredPings?: number,
  declaredLoss?: number
): SmokeBucket {
  const valid: number[] = [];
  let inferredLoss = 0;

  for (const item of rawRtts) {
    if (typeof item === "number" && Number.isFinite(item) && item >= 0) {
      valid.push(round1(item));
    } else {
      inferredLoss += 1;
    }
  }

  const totalPings = Math.max(
    valid.length + (typeof declaredLoss === "number" && declaredLoss >= 0 ? declaredLoss : inferredLoss),
    typeof declaredPings === "number" && declaredPings > 0 ? Math.round(declaredPings) : 0,
    rawRtts.length,
    1
  );
  const lossCount = Math.min(totalPings, Math.max(0, totalPings - valid.length));
  const lossPct = round2((lossCount / totalPings) * 100);

  if (valid.length === 0) {
    return {
      ts: tsSec,
      pings: totalPings,
      loss: lossCount,
      loss_pct: lossPct,
      median: null,
      avg: null,
      stddev: null,
      q: null,
    };
  }

  valid.sort((a, b) => a - b);
  const sum = valid.reduce((acc, x) => acc + x, 0);
  const avg = sum / valid.length;
  const variance = valid.reduce((acc, x) => acc + (x - avg) * (x - avg), 0) / valid.length;
  const q = QUANTILE_PCTS.map((p) => round1(percentileSorted(valid, p)));

  return {
    ts: tsSec,
    pings: totalPings,
    loss: lossCount,
    loss_pct: lossPct,
    median: q[10],
    avg: round1(avg),
    stddev: round2(Math.sqrt(variance)),
    q,
  };
}

export function mergeBuckets(alignedTs: number, buckets: SmokeBucket[]): SmokeBucket {
  if (buckets.length === 0) {
    return { ts: alignedTs, pings: 0, loss: 0, loss_pct: 0, median: null, avg: null, stddev: null, q: null };
  }
  if (buckets.length === 1) {
    return { ...buckets[0], ts: alignedTs };
  }

  let totalPings = 0;
  let totalLoss = 0;
  const medians: number[] = [];
  const avgs: number[] = [];
  const stddevs: number[] = [];
  const qBuckets: number[][] = [];

  for (const b of buckets) {
    totalPings += b.pings;
    totalLoss += b.loss;
    if (b.median !== null) medians.push(b.median);
    if (b.avg !== null) avgs.push(b.avg);
    if (b.stddev !== null) stddevs.push(b.stddev);
    if (b.q && b.q.length === QUANTILE_PCTS.length) qBuckets.push(b.q);
  }

  const pings = Math.max(1, totalPings);
  const lossPct = round2((totalLoss / pings) * 100);

  if (medians.length === 0) {
    return { ts: alignedTs, pings, loss: totalLoss, loss_pct: lossPct, median: null, avg: null, stddev: null, q: null };
  }

  medians.sort((a, b) => a - b);
  const mergedMedian = round1(percentileSorted(medians, 50));
  const mergedAvg = round1(avgs.reduce((acc, x) => acc + x, 0) / avgs.length);
  const mergedStddev = stddevs.length ? round2(stddevs.reduce((acc, x) => acc + x, 0) / stddevs.length) : null;

  let mergedQ: number[] | null = null;
  if (qBuckets.length > 0) {
    mergedQ = QUANTILE_PCTS.map((_, idx) => {
      const col = qBuckets.map((row) => row[idx]).sort((a, b) => a - b);
      if (idx === 0) return round1(col[0]);
      if (idx === QUANTILE_PCTS.length - 1) return round1(col[col.length - 1]);
      if (idx === 10) return mergedMedian;
      return round1(percentileSorted(col, 50));
    });
  }

  return { ts: alignedTs, pings, loss: totalLoss, loss_pct: lossPct, median: mergedMedian, avg: mergedAvg, stddev: mergedStddev, q: mergedQ };
}

export function computeRangeLegend(buckets: SmokeBucket[]): RangeLegend {
  const validMedians: number[] = [];
  const losses: number[] = [];
  const stddevs: number[] = [];
  let latestMedian: number | null = null;
  let latestLoss: number | null = null;

  for (const b of buckets) {
    losses.push(b.loss_pct);
    latestLoss = b.loss_pct;
    if (b.median !== null) {
      validMedians.push(b.median);
      latestMedian = b.median;
    }
    if (b.stddev !== null) {
      stddevs.push(b.stddev);
    }
  }

  if (buckets.length === 0) {
    return {
      points: 0,
      valid_points: 0,
      median_avg: null,
      median_max: null,
      median_min: null,
      median_now: null,
      loss_avg: null,
      loss_max: null,
      loss_now: null,
      stddev_avg: null,
    };
  }

  return {
    points: buckets.length,
    valid_points: validMedians.length,
    median_avg: validMedians.length ? round1(validMedians.reduce((a, b) => a + b, 0) / validMedians.length) : null,
    median_max: validMedians.length ? round1(Math.max(...validMedians)) : null,
    median_min: validMedians.length ? round1(Math.min(...validMedians)) : null,
    median_now: latestMedian,
    loss_avg: round2(losses.reduce((a, b) => a + b, 0) / losses.length),
    loss_max: round2(Math.max(...losses)),
    loss_now: latestLoss,
    stddev_avg: stddevs.length ? round2(stddevs.reduce((a, b) => a + b, 0) / stddevs.length) : null,
  };
}
