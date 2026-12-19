import { SmokeStore, UiSettings, normalizeThemeMode, normalizeUiStyle } from "../storage/store";

/**
 * 协调 Komari 插件托管配置（komari-plugin.json）与 SmokePing 独立存储（ui-settings.json）：
 * - 默认风格为 liquid-glass（液态玻璃）
 * - 若管理员在 Komari 原生插件设置弹窗修改了 ui_style，自动同步采纳
 * - 若管理员在 SmokePing 管理页 / 内嵌卡片修改了默认样式，也立即写入 ui-settings.json 生效
 */
export function resolveEffectiveUiSettings(
  store: SmokeStore,
  pluginConfig: Record<string, unknown>
): UiSettings {
  const saved = store.getUiSettings();
  const cfgStyleRaw = typeof pluginConfig.ui_style === "string" ? pluginConfig.ui_style.trim() : "";
  if (
    (cfgStyleRaw === "liquid-glass" || cfgStyleRaw === "classic") &&
    cfgStyleRaw !== saved.last_config_ui_style
  ) {
    return store.saveUiSettings({
      default_ui_style: normalizeUiStyle(cfgStyleRaw),
      last_config_ui_style: cfgStyleRaw,
    });
  }
  return {
    default_ui_style: normalizeUiStyle(saved.default_ui_style),
    default_theme_mode: normalizeThemeMode(saved.default_theme_mode),
    last_config_ui_style: saved.last_config_ui_style,
    updated_at: saved.updated_at,
  };
}
