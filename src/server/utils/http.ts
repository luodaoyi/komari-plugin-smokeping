import { server } from "@komari-monitor/plugin-sdk";
import type { Client, PluginRequest } from "@komari-monitor/plugin-sdk";
import { SmokeStore, mergePluginConfig } from "../storage/store";

declare const require: (name: string) => any;

let storeInstance: SmokeStore | null = null;

export function getStore(): SmokeStore {
  if (!storeInstance) {
    const dir = typeof __storageDir__ !== "undefined" && __storageDir__
      ? __storageDir__
      : ".smokeping-data";
    storeInstance = new SmokeStore(dir);
  }
  return storeInstance;
}

export function isAdmin(req: PluginRequest): boolean {
  const p = req.context?.principal;
  if (!p) return req.context?.role === "admin";
  return p.type === "user" || p.type === "api_key" || (Array.isArray(p.roles) && p.roles.includes("admin"));
}

export function getAgentUuid(req: PluginRequest): string {
  const p = req.context?.principal;
  if (p?.type === "agent" && p.client_uuid) return String(p.client_uuid);
  if (req.context?.client_uuid) return String(req.context.client_uuid);
  return "";
}

export function parseJsonBody<T = Record<string, unknown>>(req: PluginRequest): T | null {
  try {
    if (!req.body || !req.body.trim()) return {} as T;
    return JSON.parse(req.body) as T;
  } catch {
    return null;
  }
}

export function mergePluginConfigWithStore(
  legacyConfig: Record<string, unknown>,
  storedSettings: Record<string, unknown> | null
): Record<string, unknown> {
  return mergePluginConfig(legacyConfig, storedSettings);
}

export async function getPluginConfig(): Promise<Record<string, unknown>> {
  let legacy: Record<string, unknown> = {};
  try {
    const raw = await server.getConfig<Record<string, unknown>>();
    if (raw && typeof raw === "object") legacy = raw;
  } catch {
    // ignore
  }
  const stored = getStore().getPluginSettingsRaw();
  return mergePluginConfig(legacy, stored);
}

export async function isPublicAllowed(req: PluginRequest): Promise<boolean> {
  if (isAdmin(req)) return true;
  const cfg = await getPluginConfig();
  return cfg.public_visible !== false;
}

export async function fetchNodesMap(): Promise<Record<string, Client>> {
  try {
    const res = await server.call("common:getNodes");
    if (res && typeof res === "object" && !Array.isArray(res)) {
      if ("uuid" in res && typeof (res as Client).uuid === "string") {
        const single = res as Client;
        return { [single.uuid]: single };
      }
      return res as Record<string, Client>;
    }
  } catch {
    // ignore
  }
  return {};
}
