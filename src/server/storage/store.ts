/**
 * SmokePing 持久化存储引擎（基于 Komari __storageDir__）
 *
 * - targets.json: 探测靶点配置
 * - series/<target_id>__<node_uuid>.json: 四级 RRA 环形时间序列
 * - alerts.json: 连续丢包告警状态与冷却记录
 * - ui-settings.json: 前端默认样式与主题模式持久化
 */

import { SmokeBucket, mergeBuckets } from "../utils/stats";

declare const require: (name: string) => any;
const fs = require("fs");
const path = require("path");

export type ProbeType = "icmp" | "icmp6" | "tcp" | "http";
export type TargetMode = "manual" | "node";
export type IpVersion = "ipv4" | "ipv6";
export type RangeKey = "3h" | "24h" | "3d" | "7d" | "30d" | "30h" | "10d" | "400d";
export type UiStyle = "liquid-glass" | "classic";
export type ThemeMode = "auto" | "light" | "dark";

export interface UiSettings {
  default_ui_style: UiStyle;
  default_theme_mode: ThemeMode;
  last_config_ui_style?: string;
  updated_at: number;
}

export interface SmokeTarget {
  id: string;
  name: string;
  group: string;
  target_mode: TargetMode;
  target_node_uuid: string;
  target_ip_version: IpVersion;
  host: string;
  probe_type: ProbeType;
  port: number;
  step_sec: number;
  pings: number;
  ping_interval_ms: number;
  timeout_ms: number;
  node_uuids: string[];
  enabled: boolean;
  native_task_id?: number;
  native_owned?: boolean;
  created_at: number;
  updated_at: number;
}

export interface SeriesArchive {
  target_id: string;
  node_uuid: string;
  updated_at: number;
  r1m: SmokeBucket[];
  r5m: SmokeBucket[];
  r30m: SmokeBucket[];
  r2h: SmokeBucket[];
}

export interface AlertStateItem {
  consecutive_bad: number;
  last_alert_ts: number;
  in_alert: boolean;
}

export const RRA_CONFIG: Record<
  RangeKey,
  { tier: "r1m" | "r5m" | "r30m" | "r2h"; stepSec: number; windowSec: number; maxPoints: number }
> = {
  "3h": { tier: "r1m", stepSec: 60, windowSec: 3 * 3600, maxPoints: 360 },
  "24h": { tier: "r5m", stepSec: 300, windowSec: 24 * 3600, maxPoints: 432 },
  "3d": { tier: "r30m", stepSec: 1800, windowSec: 3 * 86400, maxPoints: 576 },
  "7d": { tier: "r30m", stepSec: 1800, windowSec: 7 * 86400, maxPoints: 576 },
  "30d": { tier: "r2h", stepSec: 7200, windowSec: 30 * 86400, maxPoints: 4800 },
  "30h": { tier: "r5m", stepSec: 300, windowSec: 30 * 3600, maxPoints: 432 },
  "10d": { tier: "r30m", stepSec: 1800, windowSec: 10 * 86400, maxPoints: 576 },
  "400d": { tier: "r2h", stepSec: 7200, windowSec: 400 * 86400, maxPoints: 4800 },
};

function safeId(raw: string): string {
  return String(raw || "").replace(/[^a-zA-Z0-9._-]/g, "_");
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf8");
    if (!raw || !raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = filePath + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data), "utf8");
  fs.renameSync(tmp, filePath);
}

export function normalizeUiStyle(raw: unknown): UiStyle {
  return raw === "classic" ? "classic" : "liquid-glass";
}

export function normalizeThemeMode(raw: unknown): ThemeMode {
  return raw === "light" || raw === "dark" ? raw : "auto";
}

export class SmokeStore {
  private readonly root: string;
  private readonly targetsFile: string;
  private readonly alertsFile: string;
  private readonly uiSettingsFile: string;
  private readonly seriesDir: string;
  private readonly cache = new Map<string, SeriesArchive>();

  constructor(storageDir: string) {
    this.root = storageDir;
    this.targetsFile = path.join(this.root, "targets.json");
    this.alertsFile = path.join(this.root, "alerts.json");
    this.uiSettingsFile = path.join(this.root, "ui-settings.json");
    this.seriesDir = path.join(this.root, "series");
    if (!fs.existsSync(this.seriesDir)) {
      fs.mkdirSync(this.seriesDir, { recursive: true });
    }
  }

  getUiSettings(): UiSettings {
    const raw = readJson<Partial<UiSettings>>(this.uiSettingsFile, {});
    return {
      default_ui_style: normalizeUiStyle(raw.default_ui_style),
      default_theme_mode: normalizeThemeMode(raw.default_theme_mode),
      last_config_ui_style: typeof raw.last_config_ui_style === "string" ? raw.last_config_ui_style : undefined,
      updated_at: Number(raw.updated_at || 0),
    };
  }

  saveUiSettings(input: Partial<UiSettings>): UiSettings {
    const prev = this.getUiSettings();
    const next: UiSettings = {
      default_ui_style: input.default_ui_style !== undefined ? normalizeUiStyle(input.default_ui_style) : prev.default_ui_style,
      default_theme_mode: input.default_theme_mode !== undefined ? normalizeThemeMode(input.default_theme_mode) : prev.default_theme_mode,
      last_config_ui_style: input.last_config_ui_style !== undefined ? input.last_config_ui_style : prev.last_config_ui_style,
      updated_at: Math.floor(Date.now() / 1000),
    };
    writeJsonAtomic(this.uiSettingsFile, next);
    return next;
  }

  getTargets(): SmokeTarget[] {
    const list = readJson<SmokeTarget[]>(this.targetsFile, []);
    return Array.isArray(list) ? list : [];
  }

  saveTargets(targets: SmokeTarget[]): void {
    writeJsonAtomic(this.targetsFile, targets);
  }

  getTargetById(id: string): SmokeTarget | undefined {
    return this.getTargets().find((t) => t.id === id);
  }

  upsertTarget(input: Partial<SmokeTarget>): SmokeTarget {
    const targets = this.getTargets();
    const now = Math.floor(Date.now() / 1000);
    const id = input.id ? safeId(input.id) : `sp_${now}_${Math.random().toString(36).slice(2, 7)}`;
    const idx = targets.findIndex((t) => t.id === id);
    const prev = idx >= 0 ? targets[idx] : undefined;

    const probeType: ProbeType =
      input.probe_type === "icmp6" ||
      input.probe_type === "tcp" ||
      input.probe_type === "http" ||
      input.probe_type === "icmp"
        ? input.probe_type
        : prev?.probe_type || "icmp";

    const targetMode: TargetMode =
      input.target_mode === "node" || (input.target_mode === undefined && prev?.target_mode === "node")
        ? "node"
        : "manual";
    const targetNodeUuid =
      targetMode === "node"
        ? String(input.target_node_uuid ?? prev?.target_node_uuid ?? "").trim().slice(0, 80)
        : "";
    const targetIpVer: IpVersion =
      input.target_ip_version === "ipv6" || (input.target_ip_version === undefined && prev?.target_ip_version === "ipv6")
        ? "ipv6"
        : "ipv4";

    const clean: SmokeTarget = {
      id,
      name: String(input.name ?? prev?.name ?? (targetMode === "node" ? id : input.host) ?? id).trim().slice(0, 80),
      group: String(input.group ?? prev?.group ?? "默认分组").trim().slice(0, 48) || "默认分组",
      target_mode: targetMode,
      target_node_uuid: targetNodeUuid,
      target_ip_version: targetIpVer,
      host: targetMode === "node" ? "" : String(input.host ?? prev?.host ?? "").trim().slice(0, 255),
      probe_type: probeType,
      port: Math.max(0, Math.min(65535, Number(input.port ?? prev?.port ?? 0) || 0)),
      step_sec: Math.max(15, Math.min(3600, Number(input.step_sec ?? prev?.step_sec ?? 60) || 60)),
      pings: Math.max(3, Math.min(50, Number(input.pings ?? prev?.pings ?? 20) || 20)),
      ping_interval_ms: Math.max(20, Math.min(2000, Number(input.ping_interval_ms ?? prev?.ping_interval_ms ?? 100) || 100)),
      timeout_ms: Math.max(500, Math.min(10000, Number(input.timeout_ms ?? prev?.timeout_ms ?? 2000) || 2000)),
      node_uuids: Array.isArray(input.node_uuids)
        ? Array.from(new Set(input.node_uuids.map((x) => String(x).trim()).filter(Boolean)))
        : prev?.node_uuids || [],
      enabled: typeof input.enabled === "boolean" ? input.enabled : (prev ? prev.enabled : true),
      native_task_id: input.native_task_id ?? prev?.native_task_id,
      native_owned: input.native_owned ?? prev?.native_owned,
      created_at: prev?.created_at || now,
      updated_at: now,
    };

    if (idx >= 0) targets[idx] = clean;
    else targets.push(clean);
    this.saveTargets(targets);
    return clean;
  }

  deleteTarget(id: string, removeSeries = true): boolean {
    const targets = this.getTargets();
    const next = targets.filter((t) => t.id !== id);
    if (next.length === targets.length) return false;
    this.saveTargets(next);

    if (removeSeries) {
      const prefix = `${safeId(id)}__`;
      try {
        const files: string[] = fs.readdirSync(this.seriesDir);
        for (const f of files) {
          if (f.startsWith(prefix) && f.endsWith(".json")) {
            fs.unlinkSync(path.join(this.seriesDir, f));
          }
        }
      } catch {
        // ignore
      }
      for (const k of Array.from(this.cache.keys())) {
        if (k.startsWith(prefix)) this.cache.delete(k);
      }
    }
    return true;
  }

  private seriesKey(targetId: string, nodeUuid: string): string {
    return `${safeId(targetId)}__${safeId(nodeUuid)}`;
  }

  private seriesPath(targetId: string, nodeUuid: string): string {
    return path.join(this.seriesDir, `${this.seriesKey(targetId, nodeUuid)}.json`);
  }

  loadSeries(targetId: string, nodeUuid: string): SeriesArchive {
    const key = this.seriesKey(targetId, nodeUuid);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const empty: SeriesArchive = {
      target_id: targetId,
      node_uuid: nodeUuid,
      updated_at: 0,
      r1m: [],
      r5m: [],
      r30m: [],
      r2h: [],
    };
    const loaded = readJson<SeriesArchive>(this.seriesPath(targetId, nodeUuid), empty);
    const normalized: SeriesArchive = {
      target_id: targetId,
      node_uuid: nodeUuid,
      updated_at: loaded.updated_at || 0,
      r1m: Array.isArray(loaded.r1m) ? loaded.r1m : [],
      r5m: Array.isArray(loaded.r5m) ? loaded.r5m : [],
      r30m: Array.isArray(loaded.r30m) ? loaded.r30m : [],
      r2h: Array.isArray(loaded.r2h) ? loaded.r2h : [],
    };
    this.cache.set(key, normalized);
    return normalized;
  }

  private upsertSlot(arr: SmokeBucket[], bucket: SmokeBucket, maxLen: number): void {
    const n = arr.length;
    if (n === 0 || arr[n - 1].ts < bucket.ts) {
      arr.push(bucket);
    } else if (arr[n - 1].ts === bucket.ts) {
      arr[n - 1] = bucket;
    } else {
      const idx = arr.findIndex((x) => x.ts === bucket.ts);
      if (idx >= 0) {
        arr[idx] = bucket;
      } else {
        arr.push(bucket);
        arr.sort((a, b) => a.ts - b.ts);
      }
    }
    if (arr.length > maxLen) {
      arr.splice(0, arr.length - maxLen);
    }
  }

  private rollupInto(
    targetArr: SmokeBucket[],
    sourceArr: SmokeBucket[],
    stepSec: number,
    alignedTs: number,
    maxLen: number
  ): void {
    const endTs = alignedTs + stepSec;
    const children = sourceArr.filter((b) => b.ts >= alignedTs && b.ts < endTs);
    if (children.length === 0) return;
    const merged = mergeBuckets(alignedTs, children);
    this.upsertSlot(targetArr, merged, maxLen);
  }

  ingestBucket(targetId: string, nodeUuid: string, rawBucket: SmokeBucket, flush = true): SeriesArchive {
    const arc = this.loadSeries(targetId, nodeUuid);
    const ts1m = Math.floor(rawBucket.ts / 60) * 60;
    const b1m: SmokeBucket = { ...rawBucket, ts: ts1m };

    this.upsertSlot(arc.r1m, b1m, RRA_CONFIG["3h"].maxPoints);

    const ts5m = Math.floor(ts1m / 300) * 300;
    this.rollupInto(arc.r5m, arc.r1m, 300, ts5m, RRA_CONFIG["30h"].maxPoints);

    const ts30m = Math.floor(ts1m / 1800) * 1800;
    this.rollupInto(arc.r30m, arc.r5m, 1800, ts30m, RRA_CONFIG["10d"].maxPoints);

    const ts2h = Math.floor(ts1m / 7200) * 7200;
    this.rollupInto(arc.r2h, arc.r30m, 7200, ts2h, RRA_CONFIG["400d"].maxPoints);

    arc.updated_at = Math.floor(Date.now() / 1000);
    if (flush) this.flushSeries(targetId, nodeUuid);
    return arc;
  }

  ingestNativeBucket(targetId: string, nodeUuid: string, rawBucket: SmokeBucket, flush = true): boolean {
    const arc = this.loadSeries(targetId, nodeUuid);
    const ts1m = Math.floor(rawBucket.ts / 60) * 60;
    const existing = arc.r1m.find((b) => b.ts === ts1m);
    if (existing) {
      if (existing.pings > 1) return false;
      if (existing.pings === rawBucket.pings && existing.loss === rawBucket.loss && existing.median === rawBucket.median) {
        return false;
      }
    }
    this.ingestBucket(targetId, nodeUuid, { ...rawBucket, ts: ts1m }, flush);
    return true;
  }

  flushSeries(targetId: string, nodeUuid: string): void {
    const arc = this.loadSeries(targetId, nodeUuid);
    writeJsonAtomic(this.seriesPath(targetId, nodeUuid), arc);
  }

  queryRange(targetId: string, nodeUuid: string, range: RangeKey, nowSec?: number): SmokeBucket[] {
    const arc = this.loadSeries(targetId, nodeUuid);
    const cfg = RRA_CONFIG[range] || RRA_CONFIG["24h"];
    const arr = arc[cfg.tier] || [];
    const end = nowSec ?? Math.floor(Date.now() / 1000);
    const cutoff = end - cfg.windowSec;
    return arr.filter((b) => b.ts >= cutoff && b.ts <= end + cfg.stepSec);
  }

  getLatestBucket(targetId: string, nodeUuid: string): SmokeBucket | null {
    const arc = this.loadSeries(targetId, nodeUuid);
    if (arc.r1m.length > 0) return arc.r1m[arc.r1m.length - 1];
    if (arc.r5m.length > 0) return arc.r5m[arc.r5m.length - 1];
    return null;
  }

  loadAlerts(): Record<string, AlertStateItem> {
    return readJson<Record<string, AlertStateItem>>(this.alertsFile, {});
  }

  saveAlerts(state: Record<string, AlertStateItem>): void {
    writeJsonAtomic(this.alertsFile, state);
  }
}
