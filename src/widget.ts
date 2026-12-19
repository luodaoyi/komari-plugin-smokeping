/**
 * 注入到 Komari 前端与后台的现代化 GUI 小组件
 * - 前台：48x48 可拖拽毛玻璃烟雾图标按钮 + 现代悬浮 GUI（含 3h/30h/10d/400d 烟雾图、PNG 导出、左下角管理入口、右下角 GitHub 链接）
 * - 后台设置弹窗：当打开 SmokePing 插件设置弹窗时，自动内嵌「监控源（节点）与靶点管理」面板，解决后台找不到设置入口的问题
 */

export const GITHUB_REPO_URL = "https://github.com/luodaoyi/komari-plugin-smokeping";

export const SMOKEPING_WIDGET_HTML = `<style id="sp-widget-style">
#sp-widget-root, #sp-widget-root * {
  box-sizing: border-box !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
}
#sp-widget-root {
  --sp-bg: rgba(15, 23, 42, 0.92);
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
  --sp-bg: rgba(255, 255, 255, 0.94);
  --sp-card: rgba(241, 245, 249, 0.85);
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
  width: 560px !important;
  max-width: calc(100vw - 24px) !important;
  max-height: 82vh !important;
  background: var(--sp-bg) !important;
  border: var(--sp-border) !important;
  border-radius: 16px !important;
  backdrop-filter: blur(28px) !important;
  -webkit-backdrop-filter: blur(28px) !important;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5) !important;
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
  gap: 10px !important;
}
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
#sp-widget-root .sp-selectors { display: flex !important; gap: 8px !important; flex-wrap: wrap !important; }
#sp-widget-root select {
  flex: 1 !important;
  min-width: 150px !important;
  padding: 6px 10px !important;
  border-radius: 8px !important;
  border: var(--sp-border) !important;
  background: var(--sp-card) !important;
  color: var(--sp-text) !important;
  font-size: 12px !important;
}
#sp-widget-root .sp-canvas-wrap {
  position: relative !important;
  background: var(--sp-chart) !important;
  border: var(--sp-border) !important;
  border-radius: 10px !important;
  padding: 8px !important;
}
#sp-widget-root canvas { width: 100% !important; height: 190px !important; display: block !important; cursor: crosshair !important; }
#sp-widget-root .sp-tip {
  display: none; position: fixed; z-index: 100010; pointer-events: none;
  background: rgba(15, 23, 42, 0.96); color: #f8fafc; border: 1px solid #475569;
  border-radius: 8px; padding: 7px 10px; font-size: 11px; line-height: 1.5;
}
#sp-widget-root .sp-ft {
  padding: 9px 16px !important;
  border-top: var(--sp-border) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  font-size: 11px !important;
  color: var(--sp-muted) !important;
}
#sp-widget-root .sp-gh {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  color: var(--sp-muted) !important;
  text-decoration: none !important;
}
#sp-widget-root .sp-gh:hover { color: var(--sp-accent) !important; }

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
  var curTargetId = "";
  var curNodeUuid = "";
  var curRange = "30h";
  var lastBuckets = [];
  var lastMeta = null;
  var lastServerTime = 0;
  var isOpen = false;

  function isAdminPath() {
    return location.pathname.indexOf("/admin") !== -1 || location.hash.indexOf("/admin") !== -1;
  }

  function isLightMode() {
    var app = document.documentElement.dataset.appearance || "";
    return app === "light";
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
        '<button type="button" class="sp-fab" id="spFabBtn" data-km-fab="true" data-km-fab-id="smokeping-widget" title="SmokePing 烟雾延迟监控（可拖拽）">' +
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
              '<span>SmokePing 延迟与抖动</span>' +
            '</div>' +
            '<div class="sp-hd-r">' +
              '<button type="button" class="sp-btn" data-range="3h">3h</button>' +
              '<button type="button" class="sp-btn active" data-range="30h">30h</button>' +
              '<button type="button" class="sp-btn" data-range="10d">10d</button>' +
              '<button type="button" class="sp-btn" data-range="400d">400d</button>' +
              '<button type="button" class="sp-btn" id="spSavePngBtn" title="导出当前烟雾图为 PNG 图片">保存图片</button>' +
              '<a class="sp-btn" href="/api/plugin/smokeping/public.html" target="_blank" rel="noopener">全屏</a>' +
              '<button type="button" class="sp-btn" id="spCloseBtn">✕</button>' +
            '</div>' +
          '</div>' +
          '<div class="sp-body">' +
            '<div class="sp-kpis">' +
              '<div class="sp-kpi"><div class="sp-kpi-l">中位延迟 (NOW / AVG)</div><div class="sp-kpi-v" id="spKpiMed">-</div></div>' +
              '<div class="sp-kpi"><div class="sp-kpi-l">丢包率 (NOW / AVG)</div><div class="sp-kpi-v" id="spKpiLoss">-</div></div>' +
              '<div class="sp-kpi"><div class="sp-kpi-l">抖动标准差 (σ)</div><div class="sp-kpi-v" id="spKpiStd">-</div></div>' +
            '</div>' +
            '<div class="sp-selectors">' +
              '<select id="spTargetSel"></select>' +
              '<select id="spNodeSel"></select>' +
            '</div>' +
            '<div class="sp-canvas-wrap">' +
              '<canvas id="spWidgetCanvas"></canvas>' +
            '</div>' +
          '</div>' +
          '<div class="sp-ft">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span id="spFootStat">20-ping burst · 400d RRA</span>' +
              '<a class="sp-gh" href="/api/admin/plugin/smokeping/admin.html" target="_blank" rel="noopener">⚙ 靶点设置</a>' +
            '</div>' +
            '<a class="sp-gh" href="' + GH_URL + '" target="_blank" rel="noopener">' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>' +
              '<span>luodaoyi/komari-plugin-smokeping</span>' +
            '</a>' +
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
    var w = Math.min(560, window.innerWidth - 24);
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
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) closePanel(); });

    panel.querySelectorAll("[data-range]").forEach(function (btn) {
      btn.onclick = function () {
        curRange = btn.getAttribute("data-range");
        panel.querySelectorAll("[data-range]").forEach(function (b) { b.classList.toggle("active", b === btn); });
        loadSeries();
      };
    });

    document.getElementById("spTargetSel").onchange = function (e) {
      curTargetId = e.target.value;
      fillNodeSel();
      loadSeries();
    };
    document.getElementById("spNodeSel").onchange = function (e) {
      curNodeUuid = e.target.value;
      loadSeries();
    };
    document.getElementById("spSavePngBtn").onclick = function () {
      var cv = document.getElementById("spWidgetCanvas");
      if (!cv) return;
      var a = document.createElement("a");
      a.download = "smokeping-" + (curTargetId || "chart") + "-" + curRange + ".png";
      a.href = cv.toDataURL("image/png");
      a.click();
    };

    var cv = document.getElementById("spWidgetCanvas");
    var tip = document.getElementById("spTip");
    cv.onmousemove = function (ev) {
      if (!lastMeta || !lastBuckets.length) return;
      var rc = cv.getBoundingClientRect();
      var x = ev.clientX - rc.left;
      if (x < lastMeta.padL || x > lastMeta.W - lastMeta.padR) { tip.style.display = "none"; return; }
      var targetTs = lastMeta.startTs + ((x - lastMeta.padL) / lastMeta.plotW) * lastMeta.winSec;
      var best = null, dist = Infinity;
      for (var i = 0; i < lastBuckets.length; i++) {
        var d = Math.abs(lastBuckets[i].ts - targetTs);
        if (d < dist) { dist = d; best = lastBuckets[i]; }
      }
      if (!best || dist > Math.max(300, lastMeta.winSec / 35)) { tip.style.display = "none"; return; }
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

  function openPanel() {
    isOpen = true;
    try { window.dispatchEvent(new CustomEvent("km:floating-card-open", { detail: { sourceId: "smokeping-widget" } })); } catch (e) {}
    positionPanel();
    var p = document.getElementById("spPanel");
    if (p) p.classList.add("sp-open");
    loadSummary();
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

  function fillNodeSel() {
    var tSel = document.getElementById("spTargetSel");
    var nSel = document.getElementById("spNodeSel");
    var targets = (summaryData && summaryData.targets) || [];
    var t = targets.find(function (x) { return x.id === curTargetId; }) || targets[0];
    if (!t) { nSel.innerHTML = ""; return; }
    curTargetId = t.id;
    tSel.value = curTargetId;
    var nodes = t.nodes || [];
    nSel.innerHTML = nodes.map(function (n) {
      return '<option value="' + esc(n.uuid) + '">' + esc((n.region || "") + " " + n.name) + '</option>';
    }).join("");
    if (nodes.length) {
      if (!nodes.some(function (n) { return n.uuid === curNodeUuid; })) curNodeUuid = nodes[0].uuid;
      nSel.value = curNodeUuid;
    }
  }

  async function loadSummary() {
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

      var tSel = document.getElementById("spTargetSel");
      if (tSel) {
        if (!targets.length) {
          tSel.innerHTML = '<option value="">暂无靶点（请点左下角设置添加）</option>';
          document.getElementById("spNodeSel").innerHTML = "";
          drawCanvas([], { window_sec: 108000, step_sec: 300 });
          return;
        }
        tSel.innerHTML = targets.map(function (t) {
          return '<option value="' + esc(t.id) + '">' + esc(t.group + " · " + t.name) + '</option>';
        }).join("");
        if (!targets.some(function (t) { return t.id === curTargetId; })) curTargetId = targets[0].id;
        fillNodeSel();
        if (isOpen) await loadSeries();
      }
    } catch (e) {}
  }

  async function loadSeries() {
    if (!curTargetId || !curNodeUuid) return;
    try {
      var r = await fetch("/api/plugin/smokeping/series?target_id=" + encodeURIComponent(curTargetId) + "&node_uuid=" + encodeURIComponent(curNodeUuid) + "&range=" + encodeURIComponent(curRange), { cache: "no-store" });
      var j = await r.json();
      if (!j || !j.ok) return;
      var rd = (j.ranges && j.ranges[curRange]) || {};
      var lg = rd.legend || {};
      lastServerTime = j.server_time || Math.floor(Date.now() / 1000);
      lastBuckets = rd.buckets || [];
      document.getElementById("spKpiMed").textContent = (lg.median_now ?? "-") + " / " + (lg.median_avg ?? "-") + " ms";
      document.getElementById("spKpiLoss").textContent = (lg.loss_now !== null && lg.loss_now !== undefined ? lg.loss_now.toFixed(1) + "%" : "-") + " / " + (lg.loss_avg !== null && lg.loss_avg !== undefined ? lg.loss_avg.toFixed(2) + "%" : "-");
      document.getElementById("spKpiStd").textContent = lg.stddev_avg !== null && lg.stddev_avg !== undefined ? lg.stddev_avg.toFixed(2) + " ms" : "-";
      drawCanvas(lastBuckets, rd);
    } catch (e) {}
  }

  function drawCanvas(buckets, rd) {
    var cv = document.getElementById("spWidgetCanvas");
    if (!cv) return;
    var dpr = window.devicePixelRatio || 1;
    var rc = cv.getBoundingClientRect();
    var W = Math.max(280, Math.floor(rc.width));
    var H = 190;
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

    var padL = 44, padR = 10, padT = 10, padB = 22;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var winSec = rd.window_sec || 108000;
    var endTs = lastServerTime || Math.floor(Date.now() / 1000);
    var startTs = endTs - winSec;

    if (!buckets || !buckets.length) {
      ctx.fillStyle = mutedC; ctx.font = "12px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("暂无采样数据，等待节点上报...", padL + plotW / 2, padT + plotH / 2);
      lastMeta = null;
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
    for (var g = 0; g <= 4; g++) {
      var val = (yMax * g) / 4, y = Math.round(yOf(val)) + 0.5;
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

    lastMeta = { padL: padL, padR: padR, plotW: plotW, W: W, startTs: startTs, winSec: winSec };
  }

  // 在后台「插件配置弹窗」内自动注入靶点与监控源直管卡片
  function mountAdminDialogHelper() {
    if (!isAdminPath()) return;
    var dialogs = document.querySelectorAll("[role='dialog']");
    for (var i = 0; i < dialogs.length; i++) {
      var dlg = dialogs[i];
      if (dlg.querySelector("#sp-admin-inline")) continue;
      var txt = dlg.textContent || "";
      if (txt.indexOf("SmokePing") === -1 && txt.indexOf("每轮连发探测包数") === -1) continue;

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
          '<input id="spInName" placeholder="名称 (如 AWS 新加坡 IPv6)" />' +
          '<input id="spInHost" placeholder="目标地址 (IP/域名/URL)" />' +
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
      await fetch("/api/plugin/smokeping/admin/targets", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wrap.querySelector("#spInName").value.trim() || host,
          host: host,
          probe_type: wrap.querySelector("#spInProto").value,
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
  setInterval(function () { if (!isAdminPath()) loadSummary(); }, 30000);
})();
</script>`;
