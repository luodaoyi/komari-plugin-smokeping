/**
 * 注入到 Komari 前端与后台的现代化 GUI 小组件（OpenAI Codex / Linear 高锐度实色风格）
 * - Flexbox 居中零 transform：彻底消除 translate(-50%, -50%) 引起的亚像素发虚
 * - 整数 DPR 锁定 Canvas + 高对比色阶（#F4F4F5 底 / #FFFFFF 卡 / #D4D4D8 边框）
 * - 左下角 GitHub 快捷链接 + 右下角「完整图表 ↗」主按钮
 * - 后台设置弹窗内嵌双主题「监控源节点与探测目标管理」卡片（支持手动地址 & 选择节点 v4/v6）
 */

export const GITHUB_REPO_URL = "https://github.com/luodaoyi/komari-plugin-smokeping";

export const SMOKEPING_WIDGET_HTML = `<style id="sp-widget-style">
#sp-widget-root, #sp-widget-root * {
  box-sizing: border-box !important;
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", Roboto, sans-serif !important;
}
#sp-widget-root {
  --sp-bg: #0c0d10;
  --sp-surface: #14161b;
  --sp-surface-2: #1c1f26;
  --sp-chart: #090a0d;
  --sp-border: #2e323d;
  --sp-border-soft: #222630;
  --sp-text: #f4f4f5;
  --sp-muted: #d4d4d8;
  --sp-subtle: #a1a1aa;
  --sp-btn-bg: #f4f4f5;
  --sp-btn-fg: #09090b;
  --sp-accent: #22c55e;
  --sp-err: #ef4444;
  --sp-grid: rgba(161, 161, 170, 0.2);
  --sp-smoke: 228, 228, 231;
  --sp-shadow: 0 24px 60px rgba(0, 0, 0, 0.78), 0 0 0 1px #2e323d;
  pointer-events: none !important;
  z-index: 99990 !important;
}
#sp-widget-root.sp-light {
  --sp-bg: #ffffff;
  --sp-surface: #f4f4f5;
  --sp-surface-2: #e4e4e7;
  --sp-chart: #ffffff;
  --sp-border: #d4d4d8;
  --sp-border-soft: #e4e4e7;
  --sp-text: #09090b;
  --sp-muted: #27272a;
  --sp-subtle: #52525b;
  --sp-btn-bg: #09090b;
  --sp-btn-fg: #ffffff;
  --sp-accent: #16a34a;
  --sp-err: #dc2626;
  --sp-grid: rgba(82, 82, 91, 0.18);
  --sp-smoke: 24, 24, 27;
  --sp-shadow: 0 24px 60px rgba(0, 0, 0, 0.28), 0 0 0 1px #d4d4d8;
}

#sp-widget-root .sp-drawer {
  display: none !important;
  position: fixed !important;
  top: auto !important;
  right: 16px !important;
  bottom: 80px !important;
  width: 472px !important;
  max-width: calc(100vw - 28px) !important;
  height: auto !important;
  max-height: calc(100vh - 104px) !important;
  background: var(--sp-bg) !important;
  border-radius: 6px !important;
  box-shadow: var(--sp-shadow) !important;
  color: var(--sp-text) !important;
  flex-direction: column !important;
  overflow: visible !important;
  pointer-events: auto !important;
  z-index: 100000 !important;
}
#sp-widget-root .sp-drawer.sp-wide {
  width: min(1060px, calc(100vw - 36px)) !important;
}
#sp-widget-root .sp-drawer.sp-open { display: flex !important; }
#sp-widget-root .sp-drawer-inner {
  display: flex !important;
  flex-direction: column !important;
  width: 100% !important;
  max-height: inherit !important;
  border-radius: 6px !important;
  overflow: hidden !important;
}
#sp-widget-root .sp-cards-grid {
  display: grid !important;
  grid-template-columns: minmax(0, 1fr) !important;
  gap: 10px !important;
}
#sp-widget-root .sp-drawer.sp-wide .sp-cards-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
}
@media (max-width: 820px) {
  #sp-widget-root .sp-drawer.sp-wide .sp-cards-grid {
    grid-template-columns: minmax(0, 1fr) !important;
  }
}
#sp-widget-root .sp-collapse-ear {
  position: absolute !important;
  left: -24px !important;
  top: 50% !important;
  margin-top: -28px !important;
  width: 24px !important;
  height: 56px !important;
  background: var(--sp-bg) !important;
  border: 1px solid var(--sp-border) !important;
  border-right: none !important;
  border-radius: 5px 0 0 5px !important;
  color: var(--sp-muted) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  box-shadow: -4px 0 12px rgba(0, 0, 0, 0.14) !important;
}
#sp-widget-root .sp-collapse-ear:hover { color: var(--sp-text) !important; background: var(--sp-surface) !important; }
#sp-widget-root .sp-fab.sp-active { border-color: var(--sp-text) !important; }

#sp-widget-root .sp-fab {
  position: fixed !important;
  width: 44px !important;
  height: 44px !important;
  border-radius: 6px !important;
  background: var(--sp-bg) !important;
  border: 1px solid var(--sp-border) !important;
  color: var(--sp-text) !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: grab !important;
  user-select: none !important;
  touch-action: none !important;
  pointer-events: auto !important;
  z-index: 99991 !important;
}
#sp-widget-root .sp-fab:hover { border-color: var(--sp-text) !important; }
#sp-widget-root .sp-fab:active { cursor: grabbing !important; }
#sp-widget-root .sp-fab-dot {
  position: absolute !important;
  top: 5px !important;
  right: 5px !important;
  width: 7px !important;
  height: 7px !important;
  border-radius: 2px !important;
  background: var(--sp-accent) !important;
}
#sp-widget-root .sp-fab-dot.alert { background: var(--sp-err) !important; }

#sp-widget-root .sp-hd {
  height: 46px !important;
  padding: 0 12px !important;
  background: var(--sp-bg) !important;
  border-bottom: 1px solid var(--sp-border) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  flex-shrink: 0 !important;
}
#sp-widget-root .sp-hd-l {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  font-weight: 600 !important;
  font-size: 13px !important;
  color: var(--sp-text) !important;
  white-space: nowrap !important;
}
#sp-widget-root .sp-hd-r { display: flex !important; align-items: center !important; gap: 6px !important; flex-shrink: 0 !important; }

#sp-widget-root .sp-seg {
  display: inline-flex !important;
  align-items: center !important;
  background: var(--sp-surface) !important;
  border: 1px solid var(--sp-border) !important;
  border-radius: 5px !important;
  padding: 2px !important;
  gap: 2px !important;
}
#sp-widget-root .sp-seg-btn {
  border: none !important;
  background: transparent !important;
  color: var(--sp-subtle) !important;
  border-radius: 3px !important;
  padding: 4px 10px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  font-variant-numeric: tabular-nums !important;
  cursor: pointer !important;
  line-height: 1.25 !important;
}
#sp-widget-root .sp-seg-btn:hover { color: var(--sp-text) !important; }
#sp-widget-root .sp-seg-btn.active {
  background: var(--sp-bg) !important;
  color: var(--sp-text) !important;
  font-weight: 600 !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12) !important;
}

#sp-widget-root .sp-icon-btn {
  height: 28px !important;
  padding: 0 9px !important;
  border: 1px solid var(--sp-border) !important;
  background: var(--sp-bg) !important;
  color: var(--sp-muted) !important;
  border-radius: 5px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  white-space: nowrap !important;
  flex-shrink: 0 !important;
  cursor: pointer !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}
#sp-widget-root .sp-icon-btn:hover { color: var(--sp-text) !important; background: var(--sp-surface) !important; }

#sp-widget-root .sp-kpi-bar {
  padding: 8px 14px !important;
  background: var(--sp-surface) !important;
  border-bottom: 1px solid var(--sp-border) !important;
  flex-shrink: 0 !important;
}
#sp-widget-root .sp-body {
  padding: 12px 14px !important;
  overflow-y: auto !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 10px !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
  background: var(--sp-surface) !important;
}
#sp-widget-root .sp-body::-webkit-scrollbar { width: 6px !important; }
#sp-widget-root .sp-body::-webkit-scrollbar-thumb { background: var(--sp-border) !important; border-radius: 2px !important; }

#sp-widget-root .sp-kpis {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  background: var(--sp-bg) !important;
  border: 1px solid var(--sp-border) !important;
  border-radius: 5px !important;
  overflow: hidden !important;
}
#sp-widget-root .sp-kpi {
  padding: 7px 12px !important;
  border-right: 1px solid var(--sp-border) !important;
  display: flex !important;
  align-items: baseline !important;
  justify-content: space-between !important;
  gap: 8px !important;
  min-width: 0 !important;
}
#sp-widget-root .sp-kpi:last-child { border-right: none !important; }
#sp-widget-root .sp-kpi-l { font-size: 11px !important; color: var(--sp-subtle) !important; font-weight: 500 !important; white-space: nowrap !important; }
#sp-widget-root .sp-kpi-v {
  font-size: 13px !important;
  font-weight: 600 !important;
  color: var(--sp-text) !important;
  font-variant-numeric: tabular-nums !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}

#sp-widget-root .sp-cards-grid {
  align-items: stretch !important;
}
#sp-widget-root .sp-chart-card {
  background: var(--sp-bg) !important;
  border: 1px solid var(--sp-border) !important;
  border-radius: 5px !important;
  overflow: hidden !important;
  display: flex !important;
  flex-direction: column !important;
  height: 100% !important;
}
#sp-widget-root .sp-chart-card.sp-active {
  border-color: var(--sp-accent) !important;
  box-shadow: inset 0 0 0 1px var(--sp-accent) !important;
}
#sp-widget-root .sp-card-top {
  height: 40px !important;
  padding: 0 12px !important;
  border-bottom: 1px solid var(--sp-border-soft) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  flex-wrap: nowrap !important;
  flex-shrink: 0 !important;
}
#sp-widget-root .sp-card-title {
  font-size: 12.5px !important;
  font-weight: 600 !important;
  color: var(--sp-text) !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#sp-widget-root .sp-card-actions {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-shrink: 0 !important;
  white-space: nowrap !important;
}
#sp-widget-root .sp-card-meta {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 11px !important;
  color: var(--sp-subtle) !important;
  font-weight: 500 !important;
  white-space: nowrap !important;
}
#sp-widget-root .sp-canvas-wrap {
  padding: 10px 14px !important;
  background: var(--sp-chart) !important;
  flex-shrink: 0 !important;
}
#sp-widget-root canvas { display: block !important; cursor: crosshair !important; }
#sp-widget-root .sp-card-legend {
  padding: 8px 12px !important;
  border-top: 1px solid var(--sp-border-soft) !important;
  background: var(--sp-surface) !important;
  display: flex !important;
  flex-wrap: wrap !important;
  align-content: flex-start !important;
  gap: 6px 12px !important;
  margin-top: auto !important;
  min-height: 46px !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 11px !important;
  color: var(--sp-subtle) !important;
  font-variant-numeric: tabular-nums !important;
}
#sp-widget-root .sp-card-legend b { color: var(--sp-text) !important; font-weight: 600 !important; }

#sp-widget-root .sp-tip {
  display: none; position: fixed; z-index: 100010; pointer-events: none;
  background: #09090b; color: #fafafa; border: 1px solid #27272a;
  border-radius: 5px; padding: 7px 10px; font-size: 11px; line-height: 1.5;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
  font-variant-numeric: tabular-nums;
}
#sp-widget-root .sp-ft {
  height: 46px !important;
  padding: 0 16px !important;
  background: var(--sp-bg) !important;
  border-top: 1px solid var(--sp-border) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  font-size: 12px !important;
  flex-shrink: 0 !important;
}
#sp-widget-root .sp-gh {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  color: var(--sp-muted) !important;
  text-decoration: none !important;
  padding: 4px 8px !important;
  border-radius: 4px !important;
  font-weight: 500 !important;
}
#sp-widget-root .sp-gh:hover { color: var(--sp-text) !important; background: var(--sp-surface) !important; }
#sp-widget-root .sp-full-btn {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  height: 28px !important;
  padding: 0 12px !important;
  border-radius: 5px !important;
  background: var(--sp-btn-bg) !important;
  border: 1px solid var(--sp-btn-bg) !important;
  color: var(--sp-btn-fg) !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  text-decoration: none !important;
  cursor: pointer !important;
}
#sp-widget-root .sp-full-btn:hover { opacity: 0.88 !important; }

/* 后台设置弹窗内嵌管理卡片（双主题适配） */
.sp-admin-inline-card {
  --sp-adm-bg: #111318;
  --sp-adm-surface: #181b22;
  --sp-adm-border: #2e323d;
  --sp-adm-text: #f4f4f5;
  --sp-adm-muted: #d4d4d8;
  --sp-adm-btn-bg: #f4f4f5;
  --sp-adm-btn-fg: #09090b;
  margin: 12px 0; padding: 12px; border-radius: 5px;
  border: 1px solid var(--sp-adm-border);
  background: var(--sp-adm-surface);
  color: var(--sp-adm-text);
  font-size: 12px;
}
.sp-admin-inline-card.sp-light {
  --sp-adm-bg: #ffffff;
  --sp-adm-surface: #f4f4f5;
  --sp-adm-border: #d4d4d8;
  --sp-adm-text: #09090b;
  --sp-adm-muted: #27272a;
  --sp-adm-btn-bg: #09090b;
  --sp-adm-btn-fg: #ffffff;
}
.sp-admin-inline-card input, .sp-admin-inline-card select {
  padding: 5px 8px; border-radius: 4px; border: 1px solid var(--sp-adm-border);
  background: var(--sp-adm-bg); color: var(--sp-adm-text); font-size: 12px;
}
.sp-admin-inline-btn {
  padding: 5px 10px; border-radius: 4px; border: 1px solid var(--sp-adm-btn-bg);
  background: var(--sp-adm-btn-bg); color: var(--sp-adm-btn-fg); font-size: 12px; font-weight: 500; cursor: pointer; text-decoration: none;
}
.sp-admin-inline-btn.ghost { background: var(--sp-adm-bg); color: var(--sp-adm-text); border-color: var(--sp-adm-border); }
</style>
<script>
(function () {
  if (window.__komariSmokePingWidgetInit) return;
  window.__komariSmokePingWidgetInit = true;
  if (location.pathname.indexOf("/api/plugin/smokeping/") !== -1 || location.pathname.indexOf("/api/admin/plugin/smokeping/") !== -1) return;

  var GH_URL = "${GITHUB_REPO_URL}";
  var POS_KEY = "sp_fab_pos_v3";
  var OPEN_KEY = "sp_drawer_open_v1";
  var WIDE_KEY = "sp_drawer_wide_v1";
  var THEME_KEY = "sp_theme_mode";
  var curRange = "24h";
  var isOpen = false;
  var isWide = false;
  var fabDragging = false;

  function isAdminPath() {
    return location.pathname.indexOf("/admin") !== -1 || location.hash.indexOf("/admin") !== -1;
  }

  function detectHostLightMode() {
    var html = document.documentElement;
    var app = html.dataset.appearance || "";
    if (app === "light") return true;
    if (app === "dark") return false;
    if (html.classList.contains("dark")) return false;
    if (html.classList.contains("light")) return true;
    try {
      var bg = getComputedStyle(document.body).backgroundColor;
      var m = bg && bg.match(/\\d+/g);
      if (m && m.length >= 3) {
        var lum = (Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000;
        return lum > 140;
      }
    } catch (e) {}
    return true;
  }

  function getThemeMode() {
    try { return localStorage.getItem(THEME_KEY) || "auto"; } catch (e) { return "auto"; }
  }

  function isLightMode() {
    var m = getThemeMode();
    if (m === "light") return true;
    if (m === "dark") return false;
    return detectHostLightMode();
  }

  function syncThemeUi(redraw) {
    var root = document.getElementById("sp-widget-root");
    if (!root) return;
    var light = isLightMode();
    root.classList.toggle("sp-light", light);
    var btn = document.getElementById("spThemeBtn");
    if (btn) {
      var mode = getThemeMode();
      btn.textContent = mode === "light" ? "亮色" : (mode === "dark" ? "暗色" : (light ? "自动·亮" : "自动·暗"));
    }
    if (redraw && isOpen) {
      var dr = document.getElementById("spDrawer");
      if (dr) {
        dr.querySelectorAll("canvas").forEach(function (cv) {
          if (cv._spState) renderWidgetChart(cv);
        });
      }
    }
  }

  function lossColor(p) {
    if (p <= 0.01) return "#16a34a";
    if (p <= 5.5) return "#0284c7";
    if (p <= 10.5) return "#2563eb";
    if (p <= 15.5) return "#9333ea";
    if (p <= 45.5) return "#ea580c";
    if (p < 99.5) return "#dc2626";
    return "#991b1b";
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function getOtherFabs(myEl) {
    var out = [];
    var all = document.querySelectorAll("[data-km-fab='true'], .nf-trigger-sq, .km-ul-trigger-btn");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el === myEl || !el.isConnected) continue;
      if (el.getAttribute("data-km-fab-id") === "smokeping-widget") continue;
      var st = getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden") continue;
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push(r);
    }
    return out;
  }

  function resolveFabPos(wantR, wantB, fab) {
    var w = window.innerWidth, h = window.innerHeight;
    var others = getOtherFabs(fab);
    var r = wantR, b = wantB;
    for (var tries = 0; tries < 8; tries++) {
      var l = w - r - 44;
      var t = h - b - 44;
      var hit = false;
      for (var i = 0; i < others.length; i++) {
        if (Math.abs(l - others[i].left) < 52 && Math.abs(t - others[i].top) < 52) {
          hit = true;
          b += 56;
          if (h - b - 44 < 20) b = Math.max(12, Math.round(h - others[i].bottom - 56));
          break;
        }
      }
      if (!hit) break;
    }
    return {
      right: Math.round(Math.max(12, Math.min(w - 56, r))),
      bottom: Math.round(Math.max(12, Math.min(h - 56, b))),
    };
  }

  function ensureMounted() {
    var root = document.getElementById("sp-widget-root");
    if (isAdminPath()) {
      if (root) root.style.setProperty("display", "none", "important");
      return;
    }
    if (!root) {
      root = document.createElement("div");
      root.id = "sp-widget-root";
      root.innerHTML =
        '<button type="button" class="sp-fab" id="spFabBtn" data-km-fab="true" data-km-fab-id="smokeping-widget" title="展开 SmokePing 右侧监控面板">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M2 12h3l2.5-6 4 12 3-8 2.5 2H22"/>' +
          '</svg>' +
          '<span class="sp-fab-dot" id="spFabDot"></span>' +
        '</button>' +
        '<div class="sp-drawer" id="spDrawer">' +
          '<button type="button" class="sp-collapse-ear" id="spExpandEar" title="向左展开宽屏视图">‹</button>' +
          '<div class="sp-drawer-inner" id="spPanel">' +
            '<div class="sp-hd">' +
              '<div class="sp-hd-l">' +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h3l2.5-6 4 12 3-8 2.5 2H22"/></svg>' +
                '<span>SmokePing</span>' +
              '</div>' +
              '<div class="sp-hd-r">' +
                '<div class="sp-seg">' +
                  '<button type="button" class="sp-seg-btn" data-range="3h">3h</button>' +
                  '<button type="button" class="sp-seg-btn active" data-range="24h">24h</button>' +
                  '<button type="button" class="sp-seg-btn" data-range="3d">3d</button>' +
                  '<button type="button" class="sp-seg-btn" data-range="7d">7d</button>' +
                  '<button type="button" class="sp-seg-btn" data-range="30d">30d</button>' +
                '</div>' +
                '<button type="button" class="sp-icon-btn" id="spThemeBtn" title="切换自动 / 亮色 / 暗色主题">自动</button>' +
                '<button type="button" class="sp-icon-btn" id="spRefreshBtn" title="刷新">刷新</button>' +
                '<button type="button" class="sp-icon-btn" id="spCloseBtn" title="收起面板">收起</button>' +
              '</div>' +
            '</div>' +
            '<div class="sp-kpi-bar">' +
              '<div class="sp-kpis">' +
                '<div class="sp-kpi"><div class="sp-kpi-l">靶点/链路</div><div class="sp-kpi-v" id="spKpiTargets">-</div></div>' +
                '<div class="sp-kpi"><div class="sp-kpi-l">中位延迟</div><div class="sp-kpi-v" id="spKpiMed">-</div></div>' +
                '<div class="sp-kpi"><div class="sp-kpi-l">状态</div><div class="sp-kpi-v" id="spKpiLoss">-</div></div>' +
              '</div>' +
            '</div>' +
            '<div class="sp-body">' +
              '<div id="spCardsList" class="sp-cards-grid">加载图表中...</div>' +
            '</div>' +
            '<div class="sp-ft">' +
              '<a class="sp-gh" href="' + GH_URL + '" target="_blank" rel="noopener" title="访问 GitHub 仓库">' +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>' +
                '<span>GitHub</span>' +
              '</a>' +
              '<a class="sp-full-btn" href="/api/plugin/smokeping/public.html" target="_blank" rel="noopener">完整图表 ↗</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="sp-tip" id="spTip"></div>';
      document.body && document.body.appendChild(root);
      bindEvents();
      placeFab();
      try {
        if (localStorage.getItem(WIDE_KEY) === "1") setWide(true, true);
        if (localStorage.getItem(OPEN_KEY) === "1") openPanel();
      } catch (e) {}
    } else {
      root.style.setProperty("display", "block", "important");
    }
    syncThemeUi(false);
  }

  function placeFab() {
    var fab = document.getElementById("spFabBtn");
    if (!fab || fabDragging) return;
    var wantR = 24;
    var wantB = 24;
    try {
      var saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (saved && typeof saved.right === "number" && typeof saved.bottom === "number") {
        wantR = saved.right;
        wantB = saved.bottom;
      }
    } catch (e) {}
    var pos = resolveFabPos(wantR, wantB, fab);
    fab.style.setProperty("left", "auto", "important");
    fab.style.setProperty("top", "auto", "important");
    fab.style.setProperty("right", pos.right + "px", "important");
    fab.style.setProperty("bottom", pos.bottom + "px", "important");
    syncDrawerBounds(pos.bottom);
  }

  function syncDrawerBounds(fabBottom) {
    var dr = document.getElementById("spDrawer");
    if (!dr) return;
    var b = typeof fabBottom === "number" ? fabBottom : 24;
    if (typeof fabBottom !== "number") {
      var fab = document.getElementById("spFabBtn");
      if (fab) {
        var rc = fab.getBoundingClientRect();
        if (rc.height > 0) b = Math.round(Math.max(12, window.innerHeight - rc.bottom));
      }
    }
    var drBottom = Math.min(Math.max(76, b + 54), Math.max(76, window.innerHeight - 240));
    dr.style.setProperty("bottom", drBottom + "px", "important");
    dr.style.setProperty("max-height", "calc(100vh - " + (drBottom + 18) + "px)", "important");
  }

  function setWide(nextWide, skipRedraw) {
    isWide = !!nextWide;
    try { localStorage.setItem(WIDE_KEY, isWide ? "1" : "0"); } catch (e) {}
    var dr = document.getElementById("spDrawer");
    var ear = document.getElementById("spExpandEar");
    if (dr) dr.classList.toggle("sp-wide", isWide);
    if (ear) {
      ear.textContent = isWide ? "›" : "‹";
      ear.title = isWide ? "收窄回右侧栏" : "向左展开宽屏视图";
    }
    if (!skipRedraw && dr && isOpen) {
      requestAnimationFrame(function () {
        dr.querySelectorAll("canvas").forEach(function (cv) {
          if (cv._spState) renderWidgetChart(cv);
        });
      });
    }
  }

  function bindEvents() {
    var fab = document.getElementById("spFabBtn");
    var drawer = document.getElementById("spDrawer");
    var panel = document.getElementById("spPanel");
    var closeBtn = document.getElementById("spCloseBtn");
    var earBtn = document.getElementById("spExpandEar");
    var dragging = false, sx = 0, sy = 0, ol = 0, ot = 0;

    fab.onpointerdown = function (e) {
      if (e.button !== 0) return;
      fab.setPointerCapture(e.pointerId);
      dragging = false; fabDragging = false; sx = e.clientX; sy = e.clientY;
      var rc = fab.getBoundingClientRect(); ol = rc.left; ot = rc.top;
    };
    fab.onpointermove = function (e) {
      if (!fab.hasPointerCapture(e.pointerId)) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragging = true; fabDragging = true;
        var w = window.innerWidth, h = window.innerHeight;
        var nl = Math.max(12, Math.min(w - 56, ol + dx));
        var nt = Math.max(12, Math.min(h - 56, ot + dy));
        var nr = Math.round(Math.max(12, w - nl - 44));
        var nb = Math.round(Math.max(12, h - nt - 44));
        fab.style.setProperty("left", "auto", "important");
        fab.style.setProperty("top", "auto", "important");
        fab.style.setProperty("right", nr + "px", "important");
        fab.style.setProperty("bottom", nb + "px", "important");
        syncDrawerBounds(nb);
      }
    };
    fab.onpointerup = function (e) {
      if (!fab.hasPointerCapture(e.pointerId)) return;
      try { fab.releasePointerCapture(e.pointerId); } catch (err) {}
      fabDragging = false;
      if (dragging) {
        var rc = fab.getBoundingClientRect();
        var nr = Math.round(Math.max(12, window.innerWidth - rc.right));
        var nb = Math.round(Math.max(12, window.innerHeight - rc.bottom));
        try { localStorage.setItem(POS_KEY, JSON.stringify({ right: nr, bottom: nb })); } catch (err) {}
        syncDrawerBounds(nb);
      } else {
        togglePanel();
      }
    };

    window.addEventListener("resize", function () {
      placeFab();
      if (isOpen && drawer) {
        drawer.querySelectorAll("canvas").forEach(function (cv) {
          if (cv._spState) renderWidgetChart(cv);
        });
      }
    });

    closeBtn.onclick = function () { closePanel(); };
    if (earBtn) earBtn.onclick = function () { setWide(!isWide, false); };
    var themeBtn = document.getElementById("spThemeBtn");
    if (themeBtn) {
      themeBtn.onclick = function () {
        var cur = getThemeMode();
        var next = cur === "auto" ? "light" : (cur === "light" ? "dark" : "auto");
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
        syncThemeUi(true);
      };
    }
    document.getElementById("spRefreshBtn").onclick = function () { loadAllCharts(); };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) closePanel(); });

    panel.querySelectorAll("[data-range]").forEach(function (btn) {
      btn.onclick = function () {
        curRange = btn.getAttribute("data-range");
        panel.querySelectorAll("[data-range]").forEach(function (b) { b.classList.toggle("active", b === btn); });
        loadAllCharts();
      };
    });
  }

  function openPanel() {
    isOpen = true;
    try { localStorage.setItem(OPEN_KEY, "1"); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("km:floating-card-open", { detail: { sourceId: "smokeping-widget" } })); } catch (e) {}
    var dr = document.getElementById("spDrawer");
    var fab = document.getElementById("spFabBtn");
    if (dr) dr.classList.add("sp-open");
    if (fab) {
      fab.classList.add("sp-active");
      fab.title = "隐藏 SmokePing 面板";
    }
    syncDrawerBounds();
    loadAllCharts();
  }
  function closePanel() {
    isOpen = false;
    try { localStorage.setItem(OPEN_KEY, "0"); } catch (e) {}
    var dr = document.getElementById("spDrawer");
    var fab = document.getElementById("spFabBtn");
    if (dr) dr.classList.remove("sp-open");
    if (fab) {
      fab.classList.remove("sp-active");
      fab.title = "展开 SmokePing 右侧监控面板";
    }
    var tip = document.getElementById("spTip");
    if (tip) tip.style.display = "none";
  }
  function togglePanel() { isOpen ? closePanel() : openPanel(); }

  window.addEventListener("km:floating-card-open", function (e) {
    if (e.detail && e.detail.sourceId !== "smokeping-widget" && isOpen) closePanel();
  });

  async function refreshBadgeOnly() {
    try {
      var r = await fetch("/api/plugin/smokeping/summary", { cache: "no-store" });
      var j = await r.json();
      if (!j || !j.ok) return;
      var targets = j.targets || [];
      var dot = document.getElementById("spFabDot");
      var hasAlert = targets.some(function (t) {
        return (t.nodes || []).some(function (n) { return n.latest && n.latest.loss_pct >= 20; });
      });
      if (dot) dot.className = "sp-fab-dot" + (hasAlert ? " alert" : "");
    } catch (e) {}
  }

  async function loadAllCharts() {
    var listEl = document.getElementById("spCardsList");
    if (!listEl) return;
    try {
      var r = await fetch("/api/plugin/smokeping/summary", { cache: "no-store" });
      var j = await r.json();
      if (!j || !j.ok) return;
      var targets = j.targets || [];

      var pairs = [];
      var latestMeds = [];
      var alertPairs = 0;
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        var nodes = t.nodes || [];
        for (var k = 0; k < nodes.length; k++) {
          var n = nodes[k];
          pairs.push({ target: t, node: n });
          if (n.latest && n.latest.median !== null) latestMeds.push(n.latest.median);
          if (n.latest && n.latest.loss_pct >= 20) alertPairs++;
        }
      }
      pairs.sort(function (a, b) {
        var ha = a.node && a.node.latest ? 1 : 0;
        var hb = b.node && b.node.latest ? 1 : 0;
        return hb - ha;
      });

      document.getElementById("spKpiTargets").textContent = targets.length + " 目标 / " + pairs.length + " 链路";
      document.getElementById("spKpiMed").textContent = latestMeds.length ? (Math.min.apply(null, latestMeds).toFixed(1) + "~" + Math.max.apply(null, latestMeds).toFixed(1) + " ms") : "-";
      document.getElementById("spKpiLoss").textContent = alertPairs > 0 ? (alertPairs + " 条高丢包") : "正常";

      if (!pairs.length) {
        listEl.innerHTML = '<div style="text-align:center;padding:28px;border:1px dashed var(--sp-border);border-radius:5px;color:var(--sp-muted);font-size:12px;background:var(--sp-bg);">暂无监控靶点，请登录后台插件配置中添加探测目标。</div>';
        return;
      }

      listEl.innerHTML = pairs.map(function (p, idx) {
        var cid = "spCv_" + idx;
        var fullTitle = (p.target.name || "") + " · " + ((p.node.region || "") + " " + (p.node.name || "")).trim();
        var modeTxt = (p.node.latest && p.node.latest.pings === 1) ? "原生1包" : (p.target.pings + "包");
        return '<div class="sp-chart-card">' +
          '<div class="sp-card-top">' +
            '<div class="sp-card-title" title="' + esc(fullTitle) + '">' + esc(fullTitle) + '</div>' +
            '<div class="sp-card-actions">' +
              '<button type="button" class="sp-icon-btn" id="spReset_' + idx + '" style="display:none;height:22px;padding:0 7px;font-size:11px;">重置</button>' +
              '<div class="sp-card-meta">' + esc(p.target.probe_type.toUpperCase()) + ' · ' + p.target.step_sec + 's · ' + modeTxt + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="sp-canvas-wrap"><canvas id="' + cid + '"></canvas></div>' +
          '<div class="sp-card-legend" id="spLg_' + idx + '">加载中...</div>' +
        '</div>';
      }).join("");

      await Promise.all(pairs.map(async function (p, idx) {
        try {
          var sr = await fetch("/api/plugin/smokeping/series?target_id=" + encodeURIComponent(p.target.id) + "&node_uuid=" + encodeURIComponent(p.node.uuid) + "&range=" + encodeURIComponent(curRange), { cache: "no-store" });
          var sj = await sr.json();
          if (!sj || !sj.ok) return;
          var rd = (sj.ranges && sj.ranges[curRange]) || {};
          var lg = rd.legend || {};
          var lgEl = document.getElementById("spLg_" + idx);
          if (lgEl) {
            lgEl.innerHTML =
              '<span>最新 <b>' + (lg.median_now ?? "-") + ' ms</b></span>' +
              '<span>均值 <b>' + (lg.median_avg ?? "-") + ' ms</b></span>' +
              '<span>范围 <b>' + (lg.median_min ?? "-") + '~' + (lg.median_max ?? "-") + ' ms</b></span>' +
              '<span>丢包 <b>' + (lg.loss_avg !== null && lg.loss_avg !== undefined ? lg.loss_avg.toFixed(2) + "%" : "-") + '</b></span>' +
              '<span>σ <b>' + (lg.stddev_avg !== null && lg.stddev_avg !== undefined ? lg.stddev_avg.toFixed(2) + " ms" : "-") + '</b></span>' +
              '<span class="sp-hint-txt" style="margin-left:auto;opacity:0.78;">点击图表启用缩放/拖动</span>';
          }
          var cv = document.getElementById("spCv_" + idx);
          if (cv) {
            var endTs = sj.server_time || Math.floor(Date.now() / 1000);
            var winSec = rd.window_sec || 108000;
            var cardEl = cv.closest(".sp-chart-card");
            cv._spState = {
              buckets: rd.buckets || [],
              rd: rd,
              fullStart: endTs - winSec,
              fullEnd: endTs,
              viewStart: endTs - winSec,
              viewEnd: endTs,
              hoverBest: null,
              active: false,
              dragging: false,
              cardEl: cardEl,
              hintEl: cardEl ? cardEl.querySelector(".sp-hint-txt") : null,
              resetBtn: document.getElementById("spReset_" + idx),
            };
            renderWidgetChart(cv);
            bindChartInteract(cv);
          }
        } catch (err) {}
      }));
    } catch (e) {}
  }

  function fmtAxisTime(ts, spanSec) {
    var d = new Date(ts * 1000);
    var pad = function (n) { return String(n).padStart(2, "0"); };
    if (spanSec <= 48 * 3600) return pad(d.getHours()) + ":" + pad(d.getMinutes());
    return pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":00";
  }

  function renderWidgetChart(cv) {
    var st = cv._spState;
    if (!st) return;
    var buckets = st.buckets, rd = st.rd;
    var isZoomed = (st.viewEnd - st.viewStart) < (st.fullEnd - st.fullStart) - 2;
    if (st.resetBtn) st.resetBtn.style.display = isZoomed ? "inline-flex" : "none";

    var wrap = cv.parentElement;
    var availW = wrap ? (wrap.clientWidth - 28) : 560;
    var W = Math.max(280, Math.floor(availW));
    var H = 186;
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    cv.style.cursor = !buckets.length ? "default" : (!st.active ? "pointer" : (st.dragging ? "grabbing" : "grab"));
    if (st.cardEl) st.cardEl.classList.toggle("sp-active", !!st.active);
    if (st.hintEl) {
      st.hintEl.textContent = st.active
        ? "已激活 · 滚轮缩放 · 拖动平移 · 点空白/Esc 退出"
        : "点击图表启用缩放/拖动";
    }
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var root = document.getElementById("sp-widget-root");
    var cs = getComputedStyle(root);
    ctx.fillStyle = cs.getPropertyValue("--sp-chart").trim();
    ctx.fillRect(0, 0, W, H);
    var gridC = cs.getPropertyValue("--sp-grid").trim();
    var textC = cs.getPropertyValue("--sp-subtle").trim();
    var smokeRgb = cs.getPropertyValue("--sp-smoke").trim();

    var padL = 48, padR = 16, padT = 12, padB = 24;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var startTs = st.viewStart, endTs = st.viewEnd;
    var spanSec = Math.max(60, endTs - startTs);

    if (!buckets || !buckets.length) {
      ctx.strokeStyle = gridC;
      ctx.strokeRect(padL + 0.5, padT + 0.5, plotW, plotH);
      ctx.fillStyle = textC;
      ctx.font = "500 12px Inter, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("暂无采样数据，等待节点上报", Math.round(padL + plotW / 2), Math.round(padT + plotH / 2 + 4));
      cv._spMeta = null;
      return;
    }

    var stepSec = rd.step_sec || 60;
    var vis = [];
    for (var i = 0; i < buckets.length; i++) {
      var bk = buckets[i];
      if (bk.ts >= startTs - stepSec && bk.ts <= endTs + stepSec) vis.push(bk);
    }

    var lows = [], highs = [];
    var srcList = vis.length ? vis : buckets;
    for (var i = 0; i < srcList.length; i++) {
      var b = srcList[i];
      if (b.q && b.q.length === 21) { lows.push(b.q[0]); highs.push(b.q[19], b.q[20]); }
      else if (b.median !== null) { lows.push(b.median); highs.push(b.median); }
    }
    highs.sort(function (a, b) { return a - b; });
    lows.sort(function (a, b) { return a - b; });
    var p98 = highs.length ? highs[Math.min(highs.length - 1, Math.floor(highs.length * 0.98))] : 100;
    var rawMax = highs.length ? Math.min(Math.max.apply(null, highs) * 1.12, p98 * 1.45) : 100;
    var rawMin = lows.length ? lows[0] : 0;
    var yMin = 0;
    if (isZoomed && lows.length && rawMax > rawMin && (st.viewEnd - st.viewStart) < (st.fullEnd - st.fullStart) * 0.65) {
      var padRange = Math.max(2, (rawMax - rawMin) * 0.15);
      yMin = Math.max(0, Math.floor((rawMin - padRange) / 5) * 5);
    }
    var yMax = Math.max(yMin + 10, Math.ceil(rawMax / 5) * 5);
    var ySpan = Math.max(1, yMax - yMin);

    var xOf = function (ts) { return padL + ((ts - startTs) / spanSec) * plotW; };
    var yOf = function (v) { return padT + plotH - ((Math.min(yMax, Math.max(yMin, v)) - yMin) / ySpan) * plotH; };

    ctx.strokeStyle = gridC;
    ctx.lineWidth = 1;
    ctx.fillStyle = textC;
    ctx.font = "500 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "right";
    for (var g = 0; g <= 3; g++) {
      var val = yMin + (ySpan * g) / 3, y = Math.floor(yOf(val)) + 0.5;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText(Math.round(val) + "ms", padL - 6, y + 4);
    }

    for (var xt = 0; xt <= 4; xt++) {
      var ts = startTs + (spanSec * xt) / 4;
      var x = Math.floor(xOf(ts)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
      ctx.textAlign = xt === 0 ? "left" : (xt === 4 ? "right" : "center");
      ctx.fillText(fmtAxisTime(ts, spanSec), x, H - 6);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    var stepPx = Math.max(2, (stepSec / spanSec) * plotW);
    for (var s = 0; s < vis.length; s++) {
      var bk = vis[s], x = xOf(bk.ts);
      if (bk.loss_pct >= 99.5) {
        ctx.fillStyle = "rgba(220,38,38,0.22)";
        ctx.fillRect(x - stepPx / 2, padT, stepPx, plotH);
      }
    }

    var maxGap = Math.max(180, stepSec * 3.5);
    for (var band = 0; band < 10; band++) {
      ctx.fillStyle = "rgba(" + smokeRgb + "," + (0.07 + (band / 10) * 0.065).toFixed(3) + ")";
      var run = [];
      var flush = function () {
        if (!run.length) return;
        ctx.beginPath();
        for (var j = 0; j < run.length; j++) {
          var xx = xOf(run[j].ts), yy = yOf(run[j].q[20 - band]);
          if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        for (var j = run.length - 1; j >= 0; j--) ctx.lineTo(xOf(run[j].ts), yOf(run[j].q[band]));
        ctx.closePath(); ctx.fill(); run = [];
      };
      for (var i = 0; i < vis.length; i++) {
        var b = vis[i];
        if (!b.q || b.q.length !== 21) { flush(); continue; }
        if (run.length && b.ts - run[run.length - 1].ts > maxGap) flush();
        run.push(b);
      }
      flush();
    }

    // 柔和 P10 / P90 边界包络线
    ctx.strokeStyle = "rgba(" + smokeRgb + ",0.28)";
    ctx.lineWidth = 1;
    for (var i = 1; i < vis.length; i++) {
      var prev = vis[i - 1], cur = vis[i];
      if (!prev.q || !cur.q || prev.q.length !== 21 || cur.q.length !== 21 || cur.ts - prev.ts > maxGap) continue;
      ctx.beginPath(); ctx.moveTo(xOf(prev.ts), yOf(prev.q[18])); ctx.lineTo(xOf(cur.ts), yOf(cur.q[18])); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xOf(prev.ts), yOf(prev.q[2])); ctx.lineTo(xOf(cur.ts), yOf(cur.q[2])); ctx.stroke();
    }

    ctx.lineWidth = 2;
    for (var i = 1; i < vis.length; i++) {
      var prev = vis[i - 1], cur = vis[i];
      if (prev.median === null || cur.median === null || cur.ts - prev.ts > maxGap) continue;
      ctx.strokeStyle = lossColor(cur.loss_pct);
      ctx.beginPath(); ctx.moveTo(xOf(prev.ts), yOf(prev.median)); ctx.lineTo(xOf(cur.ts), yOf(cur.median)); ctx.stroke();
    }
    // 孤立单点或少量样本也画圆点锚标，防止出现“有统计值但图面空白”
    for (var i = 0; i < vis.length; i++) {
      var cur = vis[i];
      if (cur.median === null) continue;
      var hasPrev = i > 0 && vis[i - 1].median !== null && (cur.ts - vis[i - 1].ts <= maxGap);
      var hasNext = i + 1 < vis.length && vis[i + 1].median !== null && (vis[i + 1].ts - cur.ts <= maxGap);
      if (!hasPrev && !hasNext) {
        ctx.fillStyle = lossColor(cur.loss_pct);
        ctx.beginPath(); ctx.arc(xOf(cur.ts), yOf(cur.median), 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (st.hoverBest && st.hoverBest.ts >= startTs && st.hoverBest.ts <= endTs) {
      var hx = Math.floor(xOf(st.hoverBest.ts)) + 0.5;
      ctx.strokeStyle = "rgba(" + smokeRgb + ",0.45)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, padT + plotH); ctx.stroke();
      ctx.setLineDash([]);
      if (st.hoverBest.median !== null) {
        var hy = yOf(st.hoverBest.median);
        ctx.fillStyle = lossColor(st.hoverBest.loss_pct);
        ctx.beginPath(); ctx.arc(hx, hy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = cs.getPropertyValue("--sp-chart").trim();
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.restore();

    cv._spMeta = { buckets: vis, padL: padL, padR: padR, plotW: plotW, W: W, startTs: startTs, spanSec: spanSec };
  }

  function deactivateWidgetCharts(exceptCv) {
    var tip = document.getElementById("spTip");
    if (tip) tip.style.display = "none";
    document.querySelectorAll("#spCardsList canvas").forEach(function (other) {
      if (other !== exceptCv && other._spState && other._spState.active) {
        other._spState.active = false;
        other._spState.dragging = false;
        other._spState.hoverBest = null;
        renderWidgetChart(other);
      }
    });
  }

  function bindChartInteract(cv) {
    var tip = document.getElementById("spTip");
    var st = cv._spState;
    if (!st) return;

    if (!window.__spChartGlobalBound) {
      window.__spChartGlobalBound = true;
      document.addEventListener("pointerdown", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest("#spCardsList canvas")) return;
        deactivateWidgetCharts(null);
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") deactivateWidgetCharts(null);
      });
    }

    if (st.resetBtn) {
      st.resetBtn.onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        st.viewStart = st.fullStart;
        st.viewEnd = st.fullEnd;
        st.hoverBest = null;
        renderWidgetChart(cv);
      };
    }

    var updateHover = function (ev) {
      var m = cv._spMeta;
      if (!m || !m.buckets.length) return;
      var rc = cv.getBoundingClientRect();
      var x = ev.clientX - rc.left;
      if (x < m.padL || x > m.W - m.padR) {
        if (st.hoverBest) { st.hoverBest = null; renderWidgetChart(cv); }
        tip.style.display = "none";
        return;
      }
      var targetTs = m.startTs + ((x - m.padL) / m.plotW) * m.spanSec;
      var best = null, dist = Infinity;
      for (var i = 0; i < m.buckets.length; i++) {
        var d = Math.abs(m.buckets[i].ts - targetTs);
        if (d < dist) { dist = d; best = m.buckets[i]; }
      }
      if (!best || dist > Math.max(300, m.spanSec / 35)) {
        if (st.hoverBest) { st.hoverBest = null; renderWidgetChart(cv); }
        tip.style.display = "none";
        return;
      }
      if (!st.hoverBest || st.hoverBest.ts !== best.ts) {
        st.hoverBest = best;
        renderWidgetChart(cv);
      }
      var dt2 = new Date(best.ts * 1000);
      var pad = function (n) { return String(n).padStart(2, "0"); };
      var tsStr = (dt2.getMonth()+1) + "-" + pad(dt2.getDate()) + " " + pad(dt2.getHours()) + ":" + pad(dt2.getMinutes());
      tip.innerHTML = "<b>" + tsStr + "</b><br>中位数: <b>" + (best.median ?? "-") + " ms</b>" +
        (best.q ? "<br>P10–P90: " + best.q[2] + "~" + best.q[18] + "ms · 全距 " + best.q[0] + "~" + best.q[20] + "ms" : "") +
        "<br>丢包: " + best.loss + "/" + best.pings + " (" + best.loss_pct.toFixed(1) + "%) · σ=" + (best.stddev ?? "-") + "ms";
      tip.style.display = "block";
      tip.style.left = Math.min(window.innerWidth - 230, ev.clientX + 12) + "px";
      tip.style.top = Math.min(window.innerHeight - 105, ev.clientY + 12) + "px";
    };

    cv.addEventListener("wheel", function (ev) {
      if (!st.active || !st.buckets.length) return;
      ev.preventDefault();
      var m = cv._spMeta;
      if (!m) return;
      var rc = cv.getBoundingClientRect();
      var x = Math.max(m.padL, Math.min(m.W - m.padR, ev.clientX - rc.left));
      var frac = (x - m.padL) / Math.max(1, m.plotW);
      var span = st.viewEnd - st.viewStart;
      var fullSpan = st.fullEnd - st.fullStart;
      var anchor = st.viewStart + frac * span;
      var minSpan = Math.max(300, (st.rd.step_sec || 60) * 5);
      var factor = ev.deltaY < 0 ? 0.78 : 1.28;
      var newSpan = Math.max(minSpan, Math.min(fullSpan, span * factor));
      var ns = anchor - frac * newSpan;
      var ne = ns + newSpan;
      if (ns < st.fullStart) { ns = st.fullStart; ne = ns + newSpan; }
      if (ne > st.fullEnd) { ne = st.fullEnd; ns = Math.max(st.fullStart, ne - newSpan); }
      st.viewStart = ns;
      st.viewEnd = ne;
      renderWidgetChart(cv);
    }, { passive: false });

    cv.onpointerdown = function (ev) {
      if (ev.button !== 0 || !st.buckets.length) return;
      if (!st.active) {
        deactivateWidgetCharts(cv);
        st.active = true;
        renderWidgetChart(cv);
        updateHover(ev);
        return;
      }
      cv.setPointerCapture(ev.pointerId);
      st.dragging = true;
      st.dragStartX = ev.clientX;
      st.dragOrigStart = st.viewStart;
      st.dragOrigEnd = st.viewEnd;
      renderWidgetChart(cv);
    };
    cv.onpointermove = function (ev) {
      if (!st.active) return;
      var m = cv._spMeta;
      if (st.dragging && cv.hasPointerCapture(ev.pointerId)) {
        var span = st.dragOrigEnd - st.dragOrigStart;
        var fullSpan = st.fullEnd - st.fullStart;
        var plotW = m ? m.plotW : 500;
        var dt = -((ev.clientX - st.dragStartX) / Math.max(1, plotW)) * span;
        var ns = st.dragOrigStart + dt;
        var ne = st.dragOrigEnd + dt;
        if (ns < st.fullStart) { ns = st.fullStart; ne = ns + span; }
        if (ne > st.fullEnd) { ne = st.fullEnd; ns = Math.max(st.fullStart, ne - span); }
        if (span >= fullSpan - 1) { ns = st.fullStart; ne = st.fullEnd; }
        st.viewStart = ns;
        st.viewEnd = ne;
        tip.style.display = "none";
        renderWidgetChart(cv);
        return;
      }
      updateHover(ev);
    };
    var endDrag = function (ev) {
      if (st.dragging) {
        st.dragging = false;
        try { cv.releasePointerCapture(ev.pointerId); } catch (err) {}
        renderWidgetChart(cv);
      }
    };
    cv.onpointerup = endDrag;
    cv.onpointercancel = endDrag;
    cv.ondblclick = function () {
      if (!st.active) return;
      st.viewStart = st.fullStart;
      st.viewEnd = st.fullEnd;
      renderWidgetChart(cv);
    };
    cv.onmouseleave = function () {
      tip.style.display = "none";
      if (st.hoverBest) { st.hoverBest = null; renderWidgetChart(cv); }
    };
  }

  function isDialogLight(el) {
    try {
      var bg = getComputedStyle(el).backgroundColor;
      var m = bg && bg.match(/\\d+/g);
      if (m && m.length >= 3 && (m.length < 4 || Number(m[3]) > 0)) {
        return ((Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000) > 140;
      }
    } catch (e) {}
    return isLightMode();
  }

  function mountAdminDialogHelper() {
    if (!isAdminPath()) return;
    var dialogs = document.querySelectorAll("[role='dialog']");
    for (var i = 0; i < dialogs.length; i++) {
      var dlg = dialogs[i];
      var existing = dlg.querySelector("#sp-admin-inline");
      if (existing) {
        existing.classList.toggle("sp-light", isDialogLight(dlg));
        continue;
      }
      var txt = dlg.textContent || "";
      if (txt.indexOf("管理源") !== -1 || txt.indexOf("添加源") !== -1) continue;
      var isSpConfigDlg =
        txt.indexOf("默认监控源节点") !== -1 ||
        txt.indexOf("每轮连发探测包数") !== -1 ||
        txt.indexOf("Default Probe Source Nodes") !== -1 ||
        txt.indexOf("Default Burst Pings") !== -1;
      if (!isSpConfigDlg) continue;

      var wrap = document.createElement("div");
      wrap.id = "sp-admin-inline";
      wrap.className = "sp-admin-inline-card" + (isDialogLight(dlg) ? " sp-light" : "");
      wrap.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<b>监控源节点与探测目标管理</b>' +
          '<div style="display:flex;gap:6px;">' +
            '<a class="sp-admin-inline-btn ghost" href="/api/admin/plugin/smokeping/admin.html" target="_blank" rel="noopener">完整管理页 ↗</a>' +
            '<a class="sp-admin-inline-btn ghost" href="/api/plugin/smokeping/public.html" target="_blank" rel="noopener">查看烟雾图 ↗</a>' +
          '</div>' +
        '</div>' +
        '<div id="spInlineList" style="margin-bottom:10px;">加载靶点列表中...</div>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">' +
          '<select id="spInMode"><option value="manual">目标类型: 手动地址</option><option value="node">目标类型: 选择节点</option></select>' +
          '<input id="spInName" placeholder="展示别名 (选填，不公开IP)" />' +
          '<input id="spInHost" placeholder="探测目标 (IP/域名，不对外公开)" />' +
          '<select id="spInTargetNode" style="display:none;"></select>' +
          '<select id="spInIpVer" style="display:none;"><option value="ipv4">节点 IPv4</option><option value="ipv6">节点 IPv6</option></select>' +
          '<select id="spInProto"><option value="icmp6">ICMPv6</option><option value="icmp">ICMPv4</option><option value="tcp">TCP</option><option value="http">HTTP</option></select>' +
          '<input id="spInGroup" value="默认分组" placeholder="分组名称" />' +
        '</div>' +
        '<div id="spInNodes" style="margin:8px 0;display:flex;flex-wrap:wrap;gap:6px;"></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<button type="button" class="sp-admin-inline-btn" id="spInAddBtn">+ 添加靶点</button>' +
          '<a href="' + GH_URL + '" target="_blank" rel="noopener" style="font-size:11px;opacity:0.85;color:inherit;">GitHub ↗</a>' +
        '</div>';

      var anchor = dlg.querySelector("form") || dlg.lastElementChild || dlg;
      anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
      initAdminInline(wrap);
    }
  }

  async function initAdminInline(wrap) {
    var modeSel = wrap.querySelector("#spInMode");
    var hostIn = wrap.querySelector("#spInHost");
    var tNodeSel = wrap.querySelector("#spInTargetNode");
    var ipVerSel = wrap.querySelector("#spInIpVer");
    var protoSel = wrap.querySelector("#spInProto");

    function syncInlineMode() {
      var isNode = modeSel.value === "node";
      hostIn.style.display = isNode ? "none" : "";
      tNodeSel.style.display = isNode ? "" : "none";
      ipVerSel.style.display = isNode ? "" : "none";
    }
    modeSel.onchange = syncInlineMode;
    ipVerSel.onchange = function () {
      if (ipVerSel.value === "ipv6" && protoSel.value === "icmp") protoSel.value = "icmp6";
      if (ipVerSel.value === "ipv4" && protoSel.value === "icmp6") protoSel.value = "icmp";
    };

    async function refresh() {
      var res = await fetch("/api/plugin/smokeping/admin/state", { credentials: "include" });
      var j = await res.json();
      if (!j || !j.ok) return;
      var listEl = wrap.querySelector("#spInlineList");
      var nodesEl = wrap.querySelector("#spInNodes");
      tNodeSel.innerHTML = (j.nodes || []).map(function (n) {
        var tag = [n.ipv4 ? "v4" : "", n.ipv6 ? "v6" : ""].filter(Boolean).join("/") || "无IP";
        return '<option value="' + esc(n.uuid) + '">' + esc((n.region || "") + " " + n.name + " [" + tag + "]") + '</option>';
      }).join("");
      nodesEl.innerHTML = (j.nodes || []).map(function (n) {
        return '<label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 7px;border:1px solid var(--sp-adm-border);border-radius:4px;cursor:pointer;"><input type="checkbox" value="' + esc(n.uuid) + '"/>' + esc((n.region || "") + " " + n.name) + '</label>';
      }).join("");
      if (!(j.targets || []).length) {
        listEl.innerHTML = '<div style="opacity:0.7;">当前暂无探测靶点，下方可直接新增。</div>';
      } else {
        listEl.innerHTML = (j.targets || []).map(function (t) {
          var addrDesc = t.target_mode === "node"
            ? ("节点 " + String(t.target_ip_version || "ipv4").toUpperCase() + " · " + (t.resolved_host || "-"))
            : t.host;
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed var(--sp-adm-border);">' +
            '<span><b>' + esc(t.name) + '</b> (' + esc(t.probe_type.toUpperCase()) + ' · ' + esc(addrDesc) + ')</span>' +
            '<button type="button" data-del="' + esc(t.id) + '" style="border:none;background:none;color:#dc2626;cursor:pointer;font-size:11px;">删除</button>' +
          '</div>';
        }).join("");
        listEl.querySelectorAll("[data-del]").forEach(function (btn) {
          btn.onclick = async function () {
            await fetch("/api/plugin/smokeping/admin/targets?id=" + encodeURIComponent(btn.getAttribute("data-del")), { method: "DELETE", credentials: "include" });
            refresh();
          };
        });
      }
    }
    wrap.querySelector("#spInAddBtn").onclick = async function () {
      var mode = modeSel.value;
      var host = hostIn.value.trim();
      if (mode === "manual" && !host) return alert("请输入目标主机 IP 或域名");
      if (mode === "node" && !tNodeSel.value) return alert("请选择目标节点");
      var nodes = Array.from(wrap.querySelectorAll("#spInNodes input:checked")).map(function (x) { return x.value; });
      var proto = protoSel.value;
      var res = await fetch("/api/plugin/smokeping/admin/targets", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wrap.querySelector("#spInName").value.trim(),
          target_mode: mode,
          target_node_uuid: mode === "node" ? tNodeSel.value : "",
          target_ip_version: mode === "node" ? ipVerSel.value : "ipv4",
          host: mode === "manual" ? host : "",
          probe_type: proto,
          group: wrap.querySelector("#spInGroup").value.trim() || "默认分组",
          node_uuids: nodes,
        }),
      });
      var j = await res.json();
      if (!res.ok || !j.ok) return alert(j.error || "保存失败");
      wrap.querySelector("#spInName").value = "";
      hostIn.value = "";
      refresh();
    };
    refresh();
  }

  function tick() {
    ensureMounted();
    mountAdminDialogHelper();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tick);
  else tick();
  setInterval(tick, 600);
  setInterval(function () { if (!isAdminPath()) refreshBadgeOnly(); }, 30000);
})();
</script>`;
