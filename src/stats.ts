/**
 * SmokePing 统计计算模块
 *
 * 将一轮（默认 20 个包）原始 RTT 数组计算成 SmokePing 标准的：
 * - median（中位线）
 * - 21 阶分位数包络线（[min, p5, p10, ..., p50, ..., p95, max]）用于绘制多层烟雾阴影
 * - loss_count / loss_pct / pings
 * - avg / stddev
 *
 * 同时支持将多个细粒度 Bucket 合并为粗粒度 RRA Bucket（5m / 30m / 2h）。
 */

export const QUANTILE_PCTS = [
  0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50,
  55, 60, 65, 70, 75, 80, 85, 90, 95, 100,
] as const;

export interface SmokeBucket {
  /** Bucket 对齐后的起始时间戳（秒） */
  ts: number;
  /** 总探测包数 */
  pings: number;
  /** 丢包数 */
  loss: number;
  /** 丢包率（0~100） */
  loss_pct: number;
  /** 有效包中位数（ms），全丢为 null */
  median: number | null;
  /** 有效包均值（ms），全丢为 null */
  avg: number | null;
  /** 标准差（ms），全丢为 null */
  stddev: number | null;
  /** 21 阶分位数（ms），全丢为 null */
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

/**
 * 根据一轮原始 RTT（<0 或 null 视为丢包）与总包数生成 SmokeBucket。
 */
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
    median: q[10], // p50
    avg: round1(avg),
    stddev: round2(Math.sqrt(variance)),
    q,
  };
}

/**
 * 合并多个细粒度 SmokeBucket 为一个粗粒度 Bucket（用于 RRA 降采样：5m / 30m / 2h）。
 * 从每个子 Bucket 的 21 阶分位数中按样本权重采样重构合并分布，保证极小存储同时保留抖动烟雾宽度。
 */
export function mergeBuckets(alignedTs: number, children: SmokeBucket[]): SmokeBucket {
  if (children.length === 0) {
    return {
      ts: alignedTs,
      pings: 0,
      loss: 0,
      loss_pct: 0,
      median: null,
      avg: null,
      stddev: null,
      q: null,
    };
  }
  if (children.length === 1) {
    return { ...children[0], ts: alignedTs };
  }

  let totalPings = 0;
  let totalLoss = 0;
  let weightedAvgSum = 0;
  let weightedValid = 0;
  const reconstructed: number[] = [];

  for (const b of children) {
    const p = Math.max(0, b.pings || 0);
    const l = Math.min(p, Math.max(0, b.loss || 0));
    const ok = Math.max(0, p - l);
    totalPings += p;
    totalLoss += l;
    if (ok > 0 && b.q && b.q.length === QUANTILE_PCTS.length) {
      weightedValid += ok;
      weightedAvgSum += (b.avg ?? b.q[10]) * ok;
      // 每个有效子 Bucket 提取其 21 阶样本代表分布，确保粗粒度层仍完整保留离散尖峰与底噪
      for (const val of b.q) {
        reconstructed.push(val);
      }
    }
  }

  if (totalPings === 0) {
    return {
      ts: alignedTs,
      pings: 0,
      loss: 0,
      loss_pct: 0,
      median: null,
      avg: null,
      stddev: null,
      q: null,
    };
  }

  const lossPct = round2((totalLoss / totalPings) * 100);
  if (reconstructed.length === 0 || weightedValid === 0) {
    return {
      ts: alignedTs,
      pings: totalPings,
      loss: totalLoss,
      loss_pct: lossPct,
      median: null,
      avg: null,
      stddev: null,
      q: null,
    };
  }

  reconstructed.sort((a, b) => a - b);
  const q = QUANTILE_PCTS.map((p) => round1(percentileSorted(reconstructed, p)));
  const avg = weightedAvgSum / weightedValid;
  const variance =
    reconstructed.reduce((acc, x) => acc + (x - avg) * (x - avg), 0) / reconstructed.length;

  return {
    ts: alignedTs,
    pings: totalPings,
    loss: totalLoss,
    loss_pct: lossPct,
    median: q[10],
    avg: round1(avg),
    stddev: round2(Math.sqrt(variance)),
    q,
  };
}

export function computeRangeLegend(buckets: SmokeBucket[]): RangeLegend {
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

  const medians: number[] = [];
  const stddevs: number[] = [];
  const losses: number[] = [];

  for (const b of buckets) {
    losses.push(b.loss_pct);
    if (b.median !== null) medians.push(b.median);
    if (b.stddev !== null) stddevs.push(b.stddev);
  }

  const last = buckets[buckets.length - 1];
  const lastValidMedian =
    last.median !== null ? last.median : (medians.length > 0 ? medians[medians.length - 1] : null);

  return {
    points: buckets.length,
    valid_points: medians.length,
    median_avg: medians.length ? round1(medians.reduce((a, b) => a + b, 0) / medians.length) : null,
    median_max: medians.length ? Math.max(...medians) : null,
    median_min: medians.length ? Math.min(...medians) : null,
    median_now: lastValidMedian,
    loss_avg: round2(losses.reduce((a, b) => a + b, 0) / losses.length),
    loss_max: Math.max(...losses),
    loss_now: last.loss_pct,
    stddev_avg: stddevs.length ? round2(stddevs.reduce((a, b) => a + b, 0) / stddevs.length) : null,
  };
}
