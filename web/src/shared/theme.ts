import type { ThemeMode, UiStyle, UiStylePref } from "./types";

const THEME_KEY = "sp_theme_mode";
const STYLE_OVERRIDE_KEY = "sp_ui_style_override";

export function detectHostLightMode(): boolean {
  const html = document.documentElement;
  const app = html.dataset.appearance || "";
  if (app === "light") return true;
  if (app === "dark") return false;
  if (html.classList.contains("dark") || html.classList.contains("sp-dark")) return false;
  if (html.classList.contains("light") || html.classList.contains("sp-light")) return true;
  try {
    const bg = getComputedStyle(document.body).backgroundColor;
    const m = bg && bg.match(/\d+/g);
    if (m && m.length >= 3) {
      const lum = (Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000;
      return lum > 140;
    }
  } catch {
    // ignore
  }
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return false;
  }
  return true;
}

export function getStoredThemeMode(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark" || v === "auto") return v;
  } catch {
    // ignore
  }
  return "auto";
}

export function setStoredThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // ignore
  }
}

export function resolveIsLight(mode: ThemeMode): boolean {
  if (mode === "light") return true;
  if (mode === "dark") return false;
  return detectHostLightMode();
}

export function nextThemeMode(cur: ThemeMode): ThemeMode {
  return cur === "auto" ? "light" : cur === "light" ? "dark" : "auto";
}

export function formatThemeLabel(mode: ThemeMode, isLight: boolean): string {
  if (mode === "light") return "亮色";
  if (mode === "dark") return "暗色";
  return isLight ? "自动·亮" : "自动·暗";
}

export function getStoredStylePref(): UiStylePref {
  try {
    const v = localStorage.getItem(STYLE_OVERRIDE_KEY);
    if (v === "liquid-glass" || v === "classic" || v === "follow") return v;
  } catch {
    // ignore
  }
  return "follow";
}

export function setStoredStylePref(pref: UiStylePref): void {
  try {
    localStorage.setItem(STYLE_OVERRIDE_KEY, pref);
  } catch {
    // ignore
  }
}

export function resolveEffectiveStyle(pref: UiStylePref, serverDefault: UiStyle): UiStyle {
  return pref === "follow" ? serverDefault : pref;
}

export function nextStylePref(cur: UiStylePref): UiStylePref {
  if (cur === "follow") return "liquid-glass";
  if (cur === "liquid-glass") return "classic";
  return "follow";
}

export function formatStyleLabel(pref: UiStylePref, serverDefault: UiStyle): string {
  if (pref === "liquid-glass") return "液态玻璃";
  if (pref === "classic") return "经典实色";
  return serverDefault === "liquid-glass" ? "默认·玻璃" : "默认·经典";
}
