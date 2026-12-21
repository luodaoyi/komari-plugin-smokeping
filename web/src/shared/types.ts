export type RangeKey = "3h" | "24h" | "3d" | "7d" | "30d" | "400d";
export type UiStyle = "liquid-glass" | "classic";
export type UiStylePref = "follow" | UiStyle;
export type ThemeMode = "auto" | "light" | "dark";
export type ProbeType = "icmp" | "icmp6" | "tcp" | "http";
export type TargetMode = "manual" | "node";
export type IpVersion = "ipv4" | "ipv6";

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

export interface SmokeNodeSummary {
  uuid: string;
  name: string;
  region: string;
  latest: SmokeBucket | null;
}

export interface SmokeTargetPublic {
  id: string;
  name: string;
  group: string;
  target_mode?: TargetMode;
  target_ip_version?: IpVersion;
  probe_type: ProbeType;
  step_sec: number;
  pings: number;
  ping_interval_ms: number;
  timeout_ms: number;
  node_uuids: string[];
  enabled: boolean;
  nodes: SmokeNodeSummary[];
}

export interface SmokeTargetAdmin extends Omit<SmokeTargetPublic, "nodes"> {
  target_node_uuid: string;
  host: string;
  port: number;
  resolved_host?: string;
}

export interface KomariNodeInfo {
  uuid: string;
  name: string;
  region: string;
  os: string;
  arch: string;
  ipv4: string;
  ipv6: string;
}

export interface SeriesRangeData {
  step_sec: number;
  window_sec: number;
  legend: RangeLegend;
  buckets: SmokeBucket[];
}

export interface SeriesResponse {
  ok: boolean;
  target: SmokeTargetPublic;
  node_uuid: string;
  server_time: number;
  ranges: Record<string, SeriesRangeData>;
}

export interface UiConfigResponse {
  ok: boolean;
  version: string;
  default_ui_style: UiStyle;
  default_theme_mode: ThemeMode;
  inject_nav?: boolean;
  updated_at: number;
}

export interface PluginSettings {
  default_nodes: string[];
  public_visible: boolean;
  default_step_sec: number;
  default_pings: number;
  alert_loss_pct: number;
  alert_cooldown_min: number;
  alert_enabled: boolean;
  alert_mask_ip: boolean;
  compat_native_ping: boolean;
  inject_nav: boolean;
  updated_at?: number;
}

export interface AdminStateResponse {
  ok: boolean;
  targets: SmokeTargetAdmin[];
  nodes: KomariNodeInfo[];
  config: Partial<PluginSettings> & Record<string, unknown>;
  ui_settings: {
    default_ui_style: UiStyle;
    default_theme_mode: ThemeMode;
    updated_at: number;
  };
}
