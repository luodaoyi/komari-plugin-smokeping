import { useEffect } from "react";

function findSmokePingConfigDialogs(): HTMLElement[] {
  if (location.pathname.indexOf("/admin") === -1 && location.hash.indexOf("/admin") === -1) {
    return [];
  }
  const res: HTMLElement[] = [];
  document.querySelectorAll("[role='dialog']").forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const txt = node.textContent || "";
    if (txt.includes("管理源") || txt.includes("添加源")) return;
    if (node.querySelector("[data-sp-config-redirect='1']")) {
      res.push(node);
    }
  });
  return res;
}

function compactRedirectDialog(dlg: HTMLElement) {
  if (dlg.getAttribute("data-sp-compacted") === "1") return;
  dlg.setAttribute("data-sp-compacted", "1");

  // Komari 插件配置弹窗默认写死了 height: min(80vh, 800px) / maxWidth: 900px，
  // 对纯跳转引导弹窗过于空旷，收紧为紧凑尺寸。
  dlg.style.height = "auto";
  dlg.style.maxWidth = "520px";
  dlg.style.overflow = "visible";

  // 隐藏已经自动禁用的「保存并重载」按钮，仅保留取消/关闭按钮。
  dlg.querySelectorAll("button").forEach((btn) => {
    const label = (btn.textContent || "").trim();
    if (
      label === "保存并重载" ||
      label === "Save and reload" ||
      label === "Save & Reload" ||
      label === "保存" ||
      label === "Save"
    ) {
      btn.style.display = "none";
    }
  });

  // 移除内部 flex-1 滚动容器可能造成的底部多余留白
  const card = dlg.querySelector("[data-sp-config-redirect='1']");
  if (card) {
    let el = card.parentElement;
    while (el && el !== dlg) {
      if (el instanceof HTMLElement && el.classList.contains("overflow-y-auto")) {
        el.style.overflowY = "visible";
        el.style.flex = "0 1 auto";
      }
      el = el.parentElement;
    }
  }
}

export function AdminDialogHelper(_props: { isLight: boolean }) {
  useEffect(() => {
    const sync = () => {
      findSmokePingConfigDialogs().forEach(compactRedirectDialog);
    };
    sync();
    const obs = new MutationObserver(() => sync());
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  return null;
}
