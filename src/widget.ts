/**
 * 注入到 Komari 前端与后台的现代化 GUI 小组件
 * - 前台：48x48 可拖拽毛玻璃烟雾图标按钮 → 点击直接在浮窗里展示所有 SmokePing 烟雾图表（不跳新页）
 *   - 左下角：GitHub 图标快捷链接（点击打开仓库）
 *   - 右下角：「完整图表 ↗」按钮（点击弹出独立全屏页面）
 *   - 严格脱敏：前台接口与渲染绝不显示任何真实 IP 地址
 * - 后台：在插件配置弹窗内自动注入「监控源节点与探测目标管理」卡片
 */

export const GITHUB_REPO_URL = "https://github.com/luodaoyi/komari-plugin-smokeping";

export const SMOKEPING_WIDGET_HTML = `<style id="sp-widget-style">
#sp-widget-root, #sp-widget-root * {
  box-sizing: border-box !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
}
#sp-widget-root {
  --sp-bg: rgba(15, 23, 42, 0.94);
  --sp-card: rgba(30, 41, 59, 0.72);
  --sp-chart: #0b1220;
  --sp-border: 1px solid rgba(148, 163, 184, 0.2);
  --sp-text: #f1f5f9;
  --sp-muted: #94a3b8;
  --sp-accent: #38bdf8;
  --sp-ok: #22c55e;
  --sp-err: #ef4444;
  --sp-grid: rgba(148, 163, 184, 0.14);
  --sp-smoke: 203, 213, 225;
  pointer-events: none !important;
  z-index: 99990 !important;
}
#sp-widget-root.sp-light {
  --sp-bg: rgba(255, 255, 255, 0.95);
  --sp-card: rgba(241, 245, 249, 0.88);
  --sp-chart: #f8fafc;
  --sp-border: 1px solid rgba(15, 23, 42, 0.12);
  --sp-text: #0f172a;
  --sp-muted: #475569;
  --sp-accent: #0284c7;
  --sp-grid: rgba(100, 116, 139, 0.22);
  --sp-smoke: 15, 23, 42;
}
#sp-widget-root .sp-fab {
  position: fixed !important;
  width: 48px !important;
  height: 48px !important;
  border-radius: 13px !important;
  background: var(--sp-bg) !important;
  border: var(--sp-border) !important;
  color: var(--sp-accent) !important;
  backdrop-filter: blur(20px) !important;
  -webkit-backdrop-filter: blur(20px) !important;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35), 0 2px 6px rgba(0, 0, 0, 0.2) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: grab !important;
  user-select: none !important;
  touch-action: none !important;
  pointer-events: auto !important;
  z-index: 99991 !important;
  transition: transform 0.15s ease, box-shadow 0.2s ease !important;
}
#sp-widget-root .sp-fab:hover {
  transform: translateY(-2px) scale(1.04) !important;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45) !important;
}
#sp-widget-root .sp-fab:active { cursor: grabbing !important; transform: scale(0.96) !important; }
#sp-widget-root .sp-fab-dot {
  position: absolute !important;
  top: -3px !important;
  right: -3px !important;
  width: 10px !important;
  height: 10px !important;
  border-radius: 50% !important;
  background: var(--sp-ok) !important;
  border: 2px solid #0f172a !important;
}
#sp-widget-root .sp-fab-dot.alert { background: var(--sp-err) !important; box-shadow: 0 0 8px var(--sp-err) !important; }

#sp-widget-root .sp-panel {
  display: none !important;
  position: fixed !important;
  width: 580px !important;
  max-width: calc(100vw - 24px) !important;
  max-height: 82vh !important;
  background: var(--sp-bg) !important;
  border: var(--sp-border) !important;
  border-radius: 16px !important;
  backdrop-filter: blur(28px) !important;
  -webkit-backdrop-filter: blur(28px) !important;
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.52) !important;
  color: var(--sp-text) !important;
  flex-direction: column !important;
  overflow: hidden !important;
  pointer-events: auto !important;
  z-index: 100001 !important;
  resize: both !important;
}
#sp-widget-root .sp-panel.sp-open {
  display: flex !important;
  animation: spPop 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
}
@keyframes spPop {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
#sp-widget-root .sp-hd {
  padding: 13px 16px !important;
  border-bottom: var(--sp-border) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  flex-shrink: 0 !important;
}
#sp-widget-root .sp-hd-l { display: flex !important; align-items: center !important; gap: 9px !important; font-weight: 700 !important; font-size: 14px !important; }
#sp-widget-root .sp-hd-r { display: flex !important; align-items: center !important; gap: 6px !important; flex-wrap: wrap !important; }
#sp-widget-root .sp-btn {
  border: var(--sp-border) !important;
  background: var(--sp-card) !important;
  color: var(--sp-text) !important;
  border-radius: 8px !important;
  padding: 4px 9px !important;
  font-size: 11px !important;
  cursor: pointer !important;
  text-decoration: none !important;
  line-height: 1.4 !important;
}
#sp-widget-root .sp-btn:hover, #sp-widget-root .sp-btn.active {
  border-color: var(--sp-accent) !important;
  color: var(--sp-accent) !important;
}
#sp-widget-root .sp-body {
  padding: 12px 16px !important;
  overflow-y: auto !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 12px !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
}
#sp-widget-root .sp-body::-webkit-scrollbar { width: 5px !important; }
#sp-widget-root .sp-body::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.25) !important; border-radius: 4px !important; }

#sp-widget-root .sp-kpis {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 8px !important;
}
#sp-widget-root .sp-kpi {
  background: var(--sp-card) !important;
  border: var(--sp-border) !important;
  border-radius: 10px !important;
  padding: 8px 10px !important;
}
#sp-widget-root .sp-kpi-l { font-size: 10px !important; color: var(--sp-muted) !important; }
#sp-widget-root .sp-kpi-v { font-size: 14px !important; font-weight: 700 !important; margin-top: 2px !important; }

#sp-widget-root .sp-chart-card {
  background: var(--sp-card) !important;
  border: var(--sp-border) !important;
  border-radius: 12px !important;
  padding: 10px 12px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}
#sp-widget-root .sp-card-top {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
}
#sp-widget-root .sp-card-title { font-size: 13px !important; font-weight: 700 !important; }
#sp-widget-root .sp-card-meta { font-size: 11px !important; color: var(--sp-muted) !important; }
#sp-widget-root .sp-canvas-wrap {
  background: var(--sp-chart) !important;
  border: var(--sp-border) !important;
  border-radius: 8px !important;
  padding: 6px !important;
}
#sp-widget-root canvas { width: 100% !important; height: 155px !important; display: block !important; cursor: crosshair !important; }
#sp-widget-root .sp-card-legend {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 10px !important;
  font-size: 11px !important;
  color: var(--sp-muted) !important;
  font-variant-numeric: tabular-nums !important;
}
#sp-widget-root .sp-card-legend b { color: var(--sp-text) !important; }

#sp-widget-root .sp-tip {
  display: none; position: fixed; z-index: 100010; pointer-events: none;
  background: rgba(15, 23, 42, 0.96); color: #f8fafc; border: 1px solid #475569;
  border-radius: 8px; padding: 7px 10px; font-size: 11px; line-height: 1.5;
}
#sp-widget-root .sp-ft {
  padding: 10px 16px !important;
  border-top: var(--sp-border) !important;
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
  border-radius: 8px !important;
  transition: color 0.15s, background 0.15s !important;
}
#sp-widget-root .sp-gh:hover { color: var(--sp-text) !important; background: var(--sp-card) !important; }
#sp-widget-root .sp-full-btn {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  padding: 5px 12px !important;
  border-radius: 8px !important;
  background: rgba(56, 189, 248, 0.15) !important;
  border: 1px solid rgba(56, 189, 248, 0.4) !important;
  color: var(--sp-accent) !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  text-decoration: none !important;
  cursor: pointer !important;
}
#sp-widget-root .sp-full-btn:hover { background: rgba(56, 189, 248, 0.25) !important; }

/* 后台设置弹窗内嵌管理卡片 */
.sp-admin-inline-card {
  margin: 12px 0; padding: 12px; border-radius: 10px;
  border: 1px solid rgba(56, 189, 248, 0.35);
  background: rgba(15, 23, 42, 0.06);
  font-size: 12px;
}
.sp-admin-inline-card input, .sp-admin-inline-card select {
  padding: 5px 8px; border-radius: 6px; border: 1px solid rgba(148,163,184,0.35);
  background: transparent; color: inherit; font-size: 12px;
}
.sp-admin-inline-btn {
  padding: 5px 10px; border-radius: 6px; border: 1px solid #0284c7;
  background: #0284c7; color: #fff; font-size: 12px; cursor: pointer; text-decoration: none;
}
.sp-admin-inline-btn.ghost { background: transparent; color: inherit; border-color: rgba(148,163,184,0.45); }
</style>
<script>
(function () {
  if (window.__komariSmokePingWidgetInit) return;
  window.__komariSmokePingWidgetInit = true;
  if (location.pathname.indexOf("/api/plugin/smokeping/") !== -1 || location.pathname.indexOf("/api/admin/plugin/smokeping/") !== -1) return;

  var GH_URL = "${GITHUB_REPO_URL}";
  var POS_KEY = "sp_fab_pos_v1";
  var summaryData = null;
  var curRange = "30h";
  var isOpen = false;

  function isAdminPath() {
    return location.pathname.indexOf("/admin") !== -1 || location.hash.indexOf("/admin") !== -1;
  }

  function isLightMode() {
    return (document.documentElement.dataset.appearance || "") === "light";
  }

  function lossColor(p) {
    if (p <= 0.01) return "#22c55e";
    if (p <= 5.5) return "#38bdf8";
    if (p <= 10.5) return "#3b82f6";
    if (p <= 15.5) return "#a855f7";
    if (p <= 45.5) return "#f97316";
    if (p < 99.5) return "#ef4444";
    return "#dc2626";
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

  function resolveFabPos(wantL, wantT, fab) {
    var w = window.innerWidth, h = window.innerHeight;
    var others = getOtherFabs(fab);
    var l = wantL, t = wantT;
    for (var tries = 0; tries < 8; tries++) {
      var hit = false;
      for (var i = 0; i < others.length; i++) {
        if (Math.abs(l - others[i].left) < 54 && Math.abs(t - others[i].top) < 54) {
          hit = true;
          t -= 60;
          if (t < 20) t = others[i].bottom + 12;
          break;
        }
      }
      if (!hit) break;
    }
    return {
      left: Math.max(12, Math.min(w - 60, l)),
      top: Math.max(12, Math.min(h - 60, t)),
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
        '<button type="button" class="sp-fab" id="spFabBtn" data-km-fab="true" data-km-fab-id="smokeping-widget" title="SmokePing 烟雾延迟监控（点击打开浮窗）">' +
          '<svg width="24" height="24" viewBox="0 0 64 64" fill="none">' +
            '<path d="M8 42 C16 26, 24 44, 32 30 C40 16, 48 38, 56 26" stroke="currentColor" stroke-opacity="0.32" stroke-width="14" stroke-linecap="round"/>' +
            '<path d="M8 42 C16 26, 24 44, 32 30 C40 16, 48 38, 56 26" stroke="#22c55e" stroke-width="3.2" stroke-linecap="round"/>' +
            '<circle cx="32" cy="30" r="3.5" fill="#38bdf8"/>' +
          '</svg>' +
          '<span class="sp-fab-dot" id="spFabDot"></span>' +
        '</button>' +
        '<div class="sp-panel" id="spPanel">' +
          '<div class="sp-hd">' +
            '<div class="sp-hd-l">' +
              '<svg width="18" height="18" viewBox="0 0 64 64" fill="none"><path d="M8 42 C16 26, 24 44, 32 30 C40 16, 48 38, 56 26" stroke="#38bdf8" stroke-opacity="0.38" stroke-width="14" stroke-linecap="round"/><path d="M8 42 C16 26, 24 44, 32 30 C40 16, 48 38, 56 26" stroke="#22c55e" stroke-width="4" stroke-linecap="round"/></svg>' +
              '<span>SmokePing 延迟与抖动监控</span>' +
            '</div>' +
            '<div class="sp-hd-r">' +
              '<button type="button" class="sp-btn" data-range="3h">3h</button>' +
              '<button type="button" class="sp-btn active" data-range="30h">30h</button>' +
              '<button type="button" class="sp-btn" data-range="10d">10d</button>' +
              '<button type="button" class="sp-btn" data-range="400d">400d</button>' +
              '<button type="button" class="sp-btn" id="spRefreshBtn">刷新</button>' +
              '<button type="button" class="sp-btn" id="spCloseBtn">✕</button>' +
            '</div>' +
          '</div>' +
          '<div class="sp-body">' +
            '<div class="sp-kpis">' +
              '<div class="sp-kpi"><div class="sp-kpi-l">探测靶点</div><div class="sp-kpi-v" id="spKpiTargets">-</div></div>' +
              '<div class="sp-kpi"><div class="sp-kpi-l">全局最新延迟</div><div class="sp-kpi-v" id="spKpiMed">-</div></div>' +
              '<div class="sp-kpi"><div class="sp-kpi-l">异常丢包</div><div class="sp-kpi-v" id="spKpiLoss">-</div></div>' +
            '</div>' +
            '<div id="spCardsList" style="display:flex;flex-direction:column;gap:10px;">加载图表中...</div>' +
          '</div>' +
          '<div class="sp-ft">' +
            '<a class="sp-gh" href="' + GH_URL + '" target="_blank" rel="noopener" title="访问 GitHub 仓库">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>' +
              '<span>GitHub</span>' +
            '</a>' +
            '<a class="sp-full-btn" href="/api/plugin/smokeping/public.html" target="_blank" rel="noopener">完整图表 ↗</a>' +
          '</div>' +
        '</div>' +
        '<div class="sp-tip" id="spTip"></div>';
      document.body && document.body.appendChild(root);
      bindEvents();
      placeFab();
    } else {
      root.style.setProperty("display", "block", "important");
    }
    if (isLightMode()) root.classList.add("sp-light");
    else root.classList.remove("sp-light");
  }

  function placeFab() {
    var fab = document.getElementById("spFabBtn");
    if (!fab) return;
    var wantL = window.innerWidth - 72;
    var wantT = window.innerHeight - 132;
    try {
      var saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (saved && typeof saved.left === "number" && typeof saved.top === "number") {
        wantL = saved.left;
        wantT = saved.top;
      }
    } catch (e) {}
    var pos = resolveFabPos(wantL, wantT, fab);
    fab.style.setProperty("left", pos.left + "px", "important");
    fab.style.setProperty("top", pos.top + "px", "important");
  }

  function positionPanel() {
    var fab = document.getElementById("spFabBtn");
    var panel = document.getElementById("spPanel");
    if (!fab || !panel) return;
    var r = fab.getBoundingClientRect();
    var w = Math.min(580, window.innerWidth - 24);
    panel.style.setProperty("width", w + "px", "important");
    var left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left - w + 48));
    panel.style.setProperty("left", left + "px", "important");
    if (r.top > window.innerHeight / 2) {
      panel.style.setProperty("bottom", Math.max(12, window.innerHeight - r.top + 10) + "px", "important");
      panel.style.setProperty("top", "auto", "important");
    } else {
      panel.style.setProperty("top", Math.max(12, r.bottom + 10) + "px", "important");
      panel.style.setProperty("bottom", "auto", "important");
    }
  }

  function bindEvents() {
    var fab = document.getElementById("spFabBtn");
    var panel = document.getElementById("spPanel");
    var closeBtn = document.getElementById("spCloseBtn");
    var dragging = false, sx = 0, sy = 0, ol = 0, ot = 0;

    fab.onpointerdown = function (e) {
      if (e.button !== 0) return;
      fab.setPointerCapture(e.pointerId);
      dragging = false; sx = e.clientX; sy = e.clientY;
      var rc = fab.getBoundingClientRect(); ol = rc.left; ot = rc.top;
    };
    fab.onpointermove = function (e) {
      if (!fab.hasPointerCapture(e.pointerId)) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragging = true;
        var nl = Math.max(12, Math.min(window.innerWidth - 60, ol + dx));
        var nt = Math.max(12, Math.min(window.innerHeight - 60, ot + dy));
        fab.style.setProperty("left", nl + "px", "important");
        fab.style.setProperty("top", nt + "px", "important");
        if (isOpen) positionPanel();
      }
    };
    fab.onpointerup = function (e) {
      if (!fab.hasPointerCapture(e.pointerId)) return;
      try { fab.releasePointerCapture(e.pointerId); } catch (err) {}
      if (dragging) {
        var rc = fab.getBoundingClientRect();
        try { localStorage.setItem(POS_KEY, JSON.stringify({ left: rc.left, top: rc.top })); } catch (err) {}
        if (isOpen) positionPanel();
      } else {
        togglePanel();
      }
    };

    closeBtn.onclick = function () { closePanel(); };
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
    try { window.dispatchEvent(new CustomEvent("km:floating-card-open", { detail: { sourceId: "smokeping-widget" } })); } catch (e) {}
    positionPanel();
    var p = document.getElementById("spPanel");
    if (p) p.classList.add("sp-open");
    loadAllCharts();
  }
  function closePanel() {
    isOpen = false;
    var p = document.getElementById("spPanel");
    if (p) p.classList.remove("sp-open");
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
      summaryData = j;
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
      summaryData = j;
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

      document.getElementById("spKpiTargets").textContent = targets.length + " 目标 / " + pairs.length + " 链路";
      document.getElementById("spKpiMed").textContent = latestMeds.length ? (Math.min.apply(null, latestMeds).toFixed(1) + "~" + Math.max.apply(null, latestMeds).toFixed(1) + " ms") : "-";
      document.getElementById("spKpiLoss").textContent = alertPairs > 0 ? (alertPairs + " 条高丢包") : "全链路正常";

      if (!pairs.length) {
        listEl.innerHTML = '<div style="text-align:center;padding:24px;color:var(--sp-muted);font-size:12px;">暂无监控靶点，请登录后台插件配置中添加探测目标。</div>';
        return;
      }

      listEl.innerHTML = pairs.map(function (p, idx) {
        var cid = "spCv_" + idx;
        return '<div class="sp-chart-card">' +
          '<div class="sp-card-top">' +
            '<div class="sp-card-title">' + esc(p.target.name) + ' · ' + esc((p.node.region || "") + " " + p.node.name) + '</div>' +
            '<div class="sp-card-meta">' + esc(p.target.probe_type.toUpperCase()) + ' · ' + p.target.step_sec + 's × ' + p.target.pings + '包</div>' +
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
              '<span>最新 <b>' + (lg.median_now ?? "-") + 'ms</b></span>' +
              '<span>均值 <b>' + (lg.median_avg ?? "-") + 'ms</b></span>' +
              '<span>范围 <b>' + (lg.median_min ?? "-") + '~' + (lg.median_max ?? "-") + 'ms</b></span>' +
              '<span>丢包 <b>' + (lg.loss_avg !== null && lg.loss_avg !== undefined ? lg.loss_avg.toFixed(2) + "%" : "-") + '</b></span>' +
              '<span>σ <b>' + (lg.stddev_avg !== null && lg.stddev_avg !== undefined ? lg.stddev_avg.toFixed(2) + "ms" : "-") + '</b></span>';
          }
          var cv = document.getElementById("spCv_" + idx);
          if (cv) {
            drawCanvas(cv, rd.buckets || [], rd, sj.server_time || Math.floor(Date.now() / 1000));
            bindHover(cv);
          }
        } catch (err) {}
      }));
    } catch (e) {}
  }

  function drawCanvas(cv, buckets, rd, serverTime) {
    var dpr = window.devicePixelRatio || 1;
    var rc = cv.getBoundingClientRect();
    var W = Math.max(260, Math.floor(rc.width));
    var H = 155;
    cv.width = W * dpr; cv.height = H * dpr;
    var ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);

    var root = document.getElementById("sp-widget-root");
    var cs = getComputedStyle(root);
    ctx.fillStyle = cs.getPropertyValue("--sp-chart").trim();
    ctx.fillRect(0, 0, W, H);
    var gridC = cs.getPropertyValue("--sp-grid").trim();
    var mutedC = cs.getPropertyValue("--sp-muted").trim();
    var smokeRgb = cs.getPropertyValue("--sp-smoke").trim();

    var padL = 42, padR = 10, padT = 10, padB = 20;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var winSec = rd.window_sec || 108000;
    var endTs = serverTime || Math.floor(Date.now() / 1000);
    var startTs = endTs - winSec;

    if (!buckets || !buckets.length) {
      ctx.fillStyle = mutedC; ctx.font = "12px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("暂无采样数据，等待节点上报...", padL + plotW / 2, padT + plotH / 2);
      cv._spMeta = null;
      return;
    }

    var highs = [];
    for (var i = 0; i < buckets.length; i++) {
      var b = buckets[i];
      if (b.q && b.q.length === 21) highs.push(b.q[19], b.q[20]);
      else if (b.median !== null) highs.push(b.median);
    }
    highs.sort(function (a, b) { return a - b; });
    var p98 = highs.length ? highs[Math.min(highs.length - 1, Math.floor(highs.length * 0.98))] : 100;
    var yMax = Math.ceil(Math.max(10, Math.min(Math.max.apply(null, highs) * 1.12, p98 * 1.45)) / 10) * 10;
    var xOf = function (ts) { return padL + ((ts - startTs) / Math.max(1, winSec)) * plotW; };
    var yOf = function (v) { return padT + plotH - (Math.min(yMax, Math.max(0, v)) / yMax) * plotH; };

    ctx.strokeStyle = gridC; ctx.fillStyle = mutedC; ctx.font = "10px monospace"; ctx.textAlign = "right";
    for (var g = 0; g <= 3; g++) {
      var val = (yMax * g) / 3, y = Math.round(yOf(val)) + 0.5;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText(Math.round(val) + "ms", padL - 4, y + 3);
    }

    var stepPx = Math.max(2, ((rd.step_sec || 300) / winSec) * plotW);
    for (var s = 0; s < buckets.length; s++) {
      var bk = buckets[s], x = xOf(bk.ts);
      if (bk.loss_pct >= 99.5) {
        ctx.fillStyle = "rgba(220,38,38,0.22)";
        ctx.fillRect(x - stepPx / 2, padT, stepPx, plotH);
      }
      ctx.fillStyle = lossColor(bk.loss_pct);
      ctx.fillRect(x - stepPx / 2, padT, Math.max(1.5, stepPx), 3);
    }

    var maxGap = Math.max(180, (rd.step_sec || 300) * 3.5);
    for (var band = 0; band < 10; band++) {
      ctx.fillStyle = "rgba(" + smokeRgb + "," + (0.055 + (band / 10) * 0.045).toFixed(3) + ")";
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
      for (var i = 0; i < buckets.length; i++) {
        var b = buckets[i];
        if (!b.q || b.q.length !== 21) { flush(); continue; }
        if (run.length && b.ts - run[run.length - 1].ts > maxGap) flush();
        run.push(b);
      }
      flush();
    }

    ctx.lineWidth = 1.8;
    for (var i = 1; i < buckets.length; i++) {
      var prev = buckets[i - 1], cur = buckets[i];
      if (prev.median === null || cur.median === null || cur.ts - prev.ts > maxGap) continue;
      ctx.strokeStyle = lossColor(cur.loss_pct);
      ctx.beginPath(); ctx.moveTo(xOf(prev.ts), yOf(prev.median)); ctx.lineTo(xOf(cur.ts), yOf(cur.median)); ctx.stroke();
    }

    cv._spMeta = { buckets: buckets, padL: padL, padR: padR, plotW: plotW, W: W, startTs: startTs, winSec: winSec };
  }

  function bindHover(cv) {
    var tip = document.getElementById("spTip");
    cv.onmousemove = function (ev) {
      var m = cv._spMeta;
      if (!m || !m.buckets.length) return;
      var rc = cv.getBoundingClientRect();
      var x = ev.clientX - rc.left;
      if (x < m.padL || x > m.W - m.padR) { tip.style.display = "none"; return; }
      var targetTs = m.startTs + ((x - m.padL) / m.plotW) * m.winSec;
      var best = null, dist = Infinity;
      for (var i = 0; i < m.buckets.length; i++) {
        var d = Math.abs(m.buckets[i].ts - targetTs);
        if (d < dist) { dist = d; best = m.buckets[i]; }
      }
      if (!best || dist > Math.max(300, m.winSec / 35)) { tip.style.display = "none"; return; }
      var dt = new Date(best.ts * 1000);
      var pad = function (n) { return String(n).padStart(2, "0"); };
      var tsStr = (dt.getMonth()+1) + "-" + pad(dt.getDate()) + " " + pad(dt.getHours()) + ":" + pad(dt.getMinutes());
      tip.innerHTML = "<b>" + tsStr + "</b><br>中位数: <b>" + (best.median ?? "-") + " ms</b>" +
        (best.q ? " (" + best.q[0] + "~" + best.q[20] + "ms)" : "") +
        "<br>丢包: " + best.loss + "/" + best.pings + " (" + best.loss_pct.toFixed(1) + "%) · σ=" + (best.stddev ?? "-") + "ms";
      tip.style.display = "block";
      tip.style.left = Math.min(window.innerWidth - 210, ev.clientX + 12) + "px";
      tip.style.top = Math.min(window.innerHeight - 90, ev.clientY + 12) + "px";
    };
    cv.onmouseleave = function () { tip.style.display = "none"; };
  }

  // 在后台「插件配置弹窗」内自动注入靶点与监控源直管卡片
  function mountAdminDialogHelper() {
    if (!isAdminPath()) return;
    var dialogs = document.querySelectorAll("[role='dialog']");
    for (var i = 0; i < dialogs.length; i++) {
      var dlg = dialogs[i];
      if (dlg.querySelector("#sp-admin-inline")) continue;
      var txt = dlg.textContent || "";
      if (txt.indexOf("SmokePing") === -1 && txt.indexOf("每轮连发探测包数") === -1 && txt.indexOf("默认监控源节点") === -1) continue;

      var wrap = document.createElement("div");
      wrap.id = "sp-admin-inline";
      wrap.className = "sp-admin-inline-card";
      wrap.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<b>🎯 监控源节点与探测目标管理</b>' +
          '<div style="display:flex;gap:6px;">' +
            '<a class="sp-admin-inline-btn ghost" href="/api/admin/plugin/smokeping/admin.html" target="_blank" rel="noopener">完整管理页 ↗</a>' +
            '<a class="sp-admin-inline-btn ghost" href="/api/plugin/smokeping/public.html" target="_blank" rel="noopener">查看烟雾图 ↗</a>' +
          '</div>' +
        '</div>' +
        '<div id="spInlineList" style="margin-bottom:10px;opacity:0.9;">加载靶点列表中...</div>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">' +
          '<input id="spInName" placeholder="展示别名 (如 AWS 新加坡 IPv6)" />' +
          '<input id="spInHost" placeholder="探测目标 (IP/域名，不对外公开)" />' +
          '<select id="spInProto"><option value="icmp6">ICMPv6</option><option value="icmp">ICMPv4</option><option value="tcp">TCP</option><option value="http">HTTP</option></select>' +
          '<input id="spInGroup" value="默认分组" placeholder="分组名称" />' +
        '</div>' +
        '<div id="spInNodes" style="margin:8px 0;display:flex;flex-wrap:wrap;gap:6px;"></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<button type="button" class="sp-admin-inline-btn" id="spInAddBtn">+ 添加靶点</button>' +
          '<a href="' + GH_URL + '" target="_blank" rel="noopener" style="font-size:11px;opacity:0.75;color:inherit;">GitHub ↗</a>' +
        '</div>';

      var anchor = dlg.querySelector("form") || dlg.lastElementChild || dlg;
      anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
      initAdminInline(wrap);
    }
  }

  async function initAdminInline(wrap) {
    async function refresh() {
      var res = await fetch("/api/plugin/smokeping/admin/state", { credentials: "include" });
      var j = await res.json();
      if (!j || !j.ok) return;
      var listEl = wrap.querySelector("#spInlineList");
      var nodesEl = wrap.querySelector("#spInNodes");
      nodesEl.innerHTML = (j.nodes || []).map(function (n) {
        return '<label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 7px;border:1px solid rgba(148,163,184,0.35);border-radius:999px;cursor:pointer;"><input type="checkbox" value="' + esc(n.uuid) + '"/>' + esc((n.region || "") + " " + n.name) + '</label>';
      }).join("");
      if (!(j.targets || []).length) {
        listEl.innerHTML = '<div style="opacity:0.7;">当前暂无探测靶点，下方可直接新增。</div>';
      } else {
        listEl.innerHTML = (j.targets || []).map(function (t) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed rgba(148,163,184,0.25);">' +
            '<span><b>' + esc(t.name) + '</b> (' + esc(t.probe_type.toUpperCase()) + ' · ' + esc(t.host) + ')</span>' +
            '<button type="button" data-del="' + esc(t.id) + '" style="border:none;background:none;color:#ef4444;cursor:pointer;font-size:11px;">删除</button>' +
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
      var host = wrap.querySelector("#spInHost").value.trim();
      if (!host) return alert("请输入目标主机 IP 或域名");
      var nodes = Array.from(wrap.querySelectorAll("#spInNodes input:checked")).map(function (x) { return x.value; });
      var proto = wrap.querySelector("#spInProto").value;
      await fetch("/api/plugin/smokeping/admin/targets", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wrap.querySelector("#spInName").value.trim() || (proto.toUpperCase() + " 探测靶点"),
          host: host,
          probe_type: proto,
          group: wrap.querySelector("#spInGroup").value.trim() || "默认分组",
          node_uuids: nodes,
        }),
      });
      wrap.querySelector("#spInName").value = "";
      wrap.querySelector("#spInHost").value = "";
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
