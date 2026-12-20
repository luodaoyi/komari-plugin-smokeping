import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AdminDialogHelper } from "../components/AdminDialogHelper";
import { FloatingDrawer } from "../components/FloatingDrawer";
import { GlassEngineRoot } from "../components/GlassShell";
import { fetchUiConfig } from "../shared/api";
import {
  getStoredStylePref,
  getStoredThemeMode,
  resolveEffectiveStyle,
  resolveIsLight,
  setStoredStylePref,
  setStoredThemeMode,
} from "../shared/theme";
import type { ThemeMode, UiStyle, UiStylePref } from "../shared/types";
import "../styles/widget.css";

type PageKind = "plugin_page" | "admin" | "public_host";

function checkPageKind(): PageKind {
  const path = location.pathname;
  const hash = location.hash;
  if (path.includes("/api/plugin/smokeping") || path.includes("/api/admin/plugin/smokeping")) {
    return "plugin_page";
  }
  if (path.includes("/admin") || hash.includes("/admin")) {
    return "admin";
  }
  return "public_host";
}

function SmokePingWidgetApp() {
  const [serverDefaultStyle, setServerDefaultStyle] = useState<UiStyle>("liquid-glass");
  const [injectNav, setInjectNav] = useState<boolean | null>(null);
  const [stylePref, setStylePref] = useState<UiStylePref>(() => getStoredStylePref());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const [isLight, setIsLight] = useState<boolean>(() => resolveIsLight(getStoredThemeMode()));
  const [pageKind, setPageKind] = useState<PageKind>(() => checkPageKind());

  useEffect(() => {
    fetchUiConfig()
      .then((cfg) => {
        if (cfg.default_ui_style === "classic" || cfg.default_ui_style === "liquid-glass") {
          setServerDefaultStyle(cfg.default_ui_style);
        }
        setInjectNav(cfg.inject_nav !== false);
      })
      .catch(() => {
        setInjectNav(true);
      });
  }, []);

  useEffect(() => {
    const syncRoute = () => setPageKind(checkPageKind());
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (...args) {
      origPush.apply(this, args);
      syncRoute();
    };
    history.replaceState = function (...args) {
      origReplace.apply(this, args);
      syncRoute();
    };
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
      history.pushState = origPush;
      history.replaceState = origReplace;
    };
  }, []);

  useEffect(() => {
    const syncLight = () => setIsLight(resolveIsLight(themeMode));
    syncLight();
    const obs = new MutationObserver(syncLight);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-appearance"] });
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", syncLight);
    return () => {
      obs.disconnect();
      mq?.removeEventListener?.("change", syncLight);
    };
  }, [themeMode]);

  useEffect(() => {
    const root = document.getElementById("sp-widget-root");
    if (!root) return;
    root.classList.toggle("sp-light", isLight);
    root.classList.toggle("sp-dark", !isLight);
    root.setAttribute("data-theme", isLight ? "light" : "dark");
    root.style.colorScheme = isLight ? "light" : "dark";
  }, [isLight]);

  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === "sp_theme_mode") setThemeMode(getStoredThemeMode());
      if (ev.key === "sp_ui_style_override") setStylePref(getStoredStylePref());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  if (pageKind === "plugin_page") {
    return null;
  }

  const uiStyle = resolveEffectiveStyle(stylePref, serverDefaultStyle);
  const showFloatingDrawer = pageKind === "public_host" && injectNav === true;

  return (
    <>
      {showFloatingDrawer && <GlassEngineRoot uiStyle={uiStyle} />}
      {showFloatingDrawer && (
        <FloatingDrawer
          uiStyle={uiStyle}
          stylePref={stylePref}
          serverDefaultStyle={serverDefaultStyle}
          themeMode={themeMode}
          isLight={isLight}
          onChangeStyle={(next) => {
            setStoredStylePref(next);
            setStylePref(next);
          }}
          onChangeTheme={(next) => {
            setStoredThemeMode(next);
            setThemeMode(next);
          }}
        />
      )}
      {pageKind === "admin" && <AdminDialogHelper isLight={isLight} />}
    </>
  );
}

function bootstrap() {
  if (typeof window === "undefined") return;
  if ((window as unknown as Record<string, unknown>).__komariSmokePingMounted) return;
  (window as unknown as Record<string, unknown>).__komariSmokePingMounted = true;

  let rootEl = document.getElementById("sp-widget-root");
  if (!rootEl) {
    rootEl = document.createElement("div");
    rootEl.id = "sp-widget-root";
    document.body.appendChild(rootEl);
  }
  createRoot(rootEl).render(<SmokePingWidgetApp />);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
