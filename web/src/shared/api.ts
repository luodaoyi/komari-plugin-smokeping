import type { AdminStateResponse, PluginSettings, SeriesResponse, SmokeTargetAdmin, SmokeTargetPublic, ThemeMode, UiConfigResponse, UiStyle } from "./types";

async function reqJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: "include", ...init });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data as T;
}

export function fetchUiConfig(): Promise<UiConfigResponse> {
  return reqJson<UiConfigResponse>("/api/plugin/smokeping/ui-config");
}

export function fetchSummary(): Promise<{ ok: boolean; server_time: number; targets: SmokeTargetPublic[] }> {
  return reqJson("/api/plugin/smokeping/summary");
}

export function fetchSeries(targetId: string, nodeUuid: string, range = "all"): Promise<SeriesResponse> {
  return reqJson(
    `/api/plugin/smokeping/series?target_id=${encodeURIComponent(targetId)}&node_uuid=${encodeURIComponent(nodeUuid)}&range=${encodeURIComponent(range)}`
  );
}

export function fetchAdminState(): Promise<AdminStateResponse> {
  return reqJson<AdminStateResponse>("/api/plugin/smokeping/admin/state");
}

export function saveTarget(payload: Partial<SmokeTargetAdmin>): Promise<{ ok: boolean; target: SmokeTargetAdmin }> {
  return reqJson("/api/plugin/smokeping/admin/targets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function deleteTarget(id: string): Promise<{ ok: boolean }> {
  return reqJson(`/api/plugin/smokeping/admin/targets?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function simulateTargetData(targetId: string, nodeUuid: string, points = 180): Promise<{ ok: boolean; generated: number }> {
  return reqJson("/api/plugin/smokeping/admin/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target_id: targetId, node_uuid: nodeUuid, points }),
  });
}

export function saveAdminUiSettings(payload: { default_ui_style?: UiStyle; default_theme_mode?: ThemeMode }): Promise<{ ok: boolean; ui_settings: AdminStateResponse["ui_settings"] }> {
  return reqJson("/api/plugin/smokeping/admin/ui-settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function saveAdminSettings(payload: Partial<PluginSettings>): Promise<{ ok: boolean; config: AdminStateResponse["config"] }> {
  return reqJson("/api/plugin/smokeping/admin/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
