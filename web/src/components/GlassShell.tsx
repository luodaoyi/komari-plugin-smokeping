import React from "react";
import {
  GlassCard,
  GlassStyles,
  GlassTabs,
  type GlassTabOption,
} from "./liquid-glass";
import {
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from "./liquid-glass/glass-popover";
import { GlassSelect, type GlassSelectOption } from "./liquid-glass/glass-select";
import { Checkbox } from "./liquid-glass/controls/Checkbox";
import { Switch } from "./liquid-glass/controls/Switch";
import type { UiStyle } from "../shared/types";

export function GlassEngineRoot({ uiStyle }: { uiStyle: UiStyle }) {
  if (uiStyle !== "liquid-glass") return null;
  return <GlassStyles />;
}

/**
 * Apple HIG Liquid Glass 外壳容器（严格遵循 WWDC25 Session 219 规范）：
 * - 悬浮抽屉 (clearBackdrop=true)：仅此最外层浮动导航容器使用 WebGL2 真实弯曲倒角折射
 *   `bendMode: "bezel"` + `frostMix: 0.22`（外缘 ~26px 弯液面保持高清晰物理折射与微色散，
 *   内部文字区域走 `FROST_PASS` 3× 降采样快速模糊保证易读性与 60 FPS）。
 *   只使用 WebGL2 自身单一锐利 `rimShine` 镜面边缘光，不再叠加多余 CSS 脏边框。
 * - 独立页面 (clearBackdrop=false)：纯 GPU 合成的 `.sp-lg-surface` + 单层双角高光环。
 */
export function SurfaceShell({
  uiStyle,
  isLight,
  live = false,
  clearBackdrop = true,
  flushRight = false,
  className = "",
  style,
  children,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  live?: boolean;
  clearBackdrop?: boolean;
  flushRight?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  if (uiStyle === "liquid-glass") {
    const glassRadius = flushRight ? "rounded-l-[28px] rounded-r-none" : "rounded-[24px]";
    if (!clearBackdrop) {
      return (
        <div
          className={`sp-lg-surface sp-lg-rim ${glassRadius} overflow-hidden ${className}`}
          style={style}
        >
          <div data-glass-skip="" className="relative z-10 flex flex-col w-full h-full min-h-0">
            {children}
          </div>
        </div>
      );
    }
    return (
      <div
        className={`relative ${glassRadius} overflow-hidden ${
          isLight
            ? "shadow-[0_24px_60px_-14px_rgba(15,23,42,0.18),0_4px_16px_-4px_rgba(15,23,42,0.08)]"
            : "shadow-[0_28px_72px_-16px_rgba(0,0,0,0.62),0_6px_20px_-6px_rgba(0,0,0,0.36)]"
        } ${className}`}
        style={style}
      >
        <GlassCard
          material="clear"
          blur={14}
          tint={isLight ? 0.28 : 0.36}
          live={live}
          optics={{
            bendMode: "bezel",
            bendDepth: 0.14,
            refraction: 1.9,
            dispersion: 0.65,
            zoom: 1.0,
            frostMix: 0.22,
            rimShine: isLight ? 0.95 : 0.78,
            tintColor: isLight ? "#fafcff" : "#0b101d",
            borderColor: "#ffffff",
            borderAlpha: 0,
            borderWidth: 0,
            outlineColor: isLight ? "#0f172a" : "#000000",
            outlineAlpha: isLight ? 0.08 : 0.32,
            outlineWidth: 0.6,
            light: 0.22,
            cursorLight: false,
            mirror: 0,
            saturation: isLight ? 1.85 : 1.7,
            shadow: 0,
          }}
          className={`pointer-events-none !absolute inset-0 ${glassRadius} will-change-transform [transform:translateZ(0)]`}
        />
        <div data-glass-skip="" className="relative z-10 flex flex-col w-full h-full min-h-0">
          {children}
        </div>
      </div>
    );
  }
  return (
    <div
      className={`${
        flushRight ? "rounded-l-md rounded-r-none border-r-0" : "rounded-md"
      } border border-[var(--sp-border)] bg-[var(--sp-bg)] shadow-[0_8px_24px_rgba(0,0,0,0.22)] overflow-hidden ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

/**
 * 图表内容层容器（遵循 Apple HIG "禁止 Glass on Glass" 规范）：
 * - 在悬浮抽屉的 Liquid Glass 之上，使用纯净克制的**标准微透内容层**（`rounded-[16px]`
 *   严格对齐外层 `28px - 12px = 16px` 同心圆角），不叠加阴影和玻璃高光边，
 *   让外层真正的 Liquid Glass 成为唯一视觉主角，同时杜绝“白色纸贴纸”观感。
 */
export function CardShell({
  uiStyle,
  isLight,
  active,
  className = "",
  children,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  active?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <div
        style={{ contain: "layout style paint" }}
        className={`rounded-[16px] flex flex-col h-full overflow-hidden transition-colors ${
          isLight
            ? "bg-white/[0.46] border border-slate-900/[0.06]"
            : "bg-white/[0.06] border border-white/[0.08]"
        } ${active ? "ring-[1.5px] ring-[#0a84ff]/85" : ""} ${className}`}
      >
        {children}
      </div>
    );
  }
  return (
    <div
      className={`rounded-[5px] border bg-[var(--sp-bg)] flex flex-col h-full overflow-hidden ${
        active
          ? "border-[var(--sp-accent)] shadow-[inset_0_0_0_1px_var(--sp-accent)]"
          : "border-[var(--sp-border)]"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Apple HIG 导航层 Capsule 按钮：
 * - 在 Liquid Glass 表面之上使用纯粹通透的填充与微高光（避免 WebGL2 tinted 按钮在暗色下
 *   变成“黑洞”、在亮色下变成“灰泥巴”），同时少建 5 个多余 canvas，性能更高。
 */
export function ControlButton({
  uiStyle,
  isLight,
  active,
  onClick,
  title,
  type = "button",
  className = "",
  children,
}: {
  uiStyle: UiStyle;
  isLight?: boolean;
  active?: boolean;
  onClick?: () => void;
  title?: string;
  type?: "button" | "submit" | "reset";
  className?: string;
  children: React.ReactNode;
}) {
  if (uiStyle === "liquid-glass") {
    const toneCls = active
      ? "bg-[#007aff]/90 hover:bg-[#007aff] text-white border border-white/30 shadow-[0_4px_14px_-2px_rgba(0,122,255,0.42),inset_0_1px_0_rgba(255,255,255,0.38)]"
      : isLight
      ? "bg-white/[0.58] hover:bg-white/[0.82] text-slate-900 border border-white/85 shadow-[0_1px_3px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.95)]"
      : "bg-white/[0.12] hover:bg-white/[0.20] text-white/95 border border-white/[0.18] shadow-[0_1px_4px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.22)]";
    return (
      <button
        type={type}
        onClick={onClick}
        title={title}
        className={`h-7 px-3 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center transition-all active:scale-[0.97] ${toneCls} ${className}`}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type={type}
      onClick={onClick}
      title={title}
      className={`h-7 px-2.5 rounded-[5px] border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center ${
        active
          ? "border-blue-600 bg-blue-600 text-white"
          : "border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface)]"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function ControlLink({
  uiStyle,
  isLight,
  href,
  target,
  rel,
  className = "",
  children,
}: {
  uiStyle: UiStyle;
  isLight?: boolean;
  href: string;
  target?: string;
  rel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (uiStyle === "liquid-glass") {
    const toneCls = isLight
      ? "bg-white/[0.58] hover:bg-white/[0.82] text-slate-900 border border-white/85 shadow-[0_1px_3px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.95)]"
      : "bg-white/[0.12] hover:bg-white/[0.20] text-white/95 border border-white/[0.18] shadow-[0_1px_4px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.22)]";
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        className={`h-7 px-3 rounded-full text-xs font-medium whitespace-nowrap shrink-0 no-underline inline-flex items-center justify-center transition-all active:scale-[0.97] ${toneCls} ${className}`}
      >
        {children}
      </a>
    );
  }
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={`h-7 px-2.5 rounded-[5px] border border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface)] text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center justify-center no-underline ${className}`}
    >
      {children}
    </a>
  );
}

/**
 * 苹果式分段控制器：凹槽极淡透明底轨 + 单颗悬浮晶莹 Capsule 选中滑块（WebGL2 GlassLens）。
 */
export function RangeSelector<T extends string>({
  uiStyle,
  value,
  onChange,
  options,
  ariaLabel = "时间范围",
}: {
  uiStyle: UiStyle;
  value: T;
  onChange: (next: T) => void;
  options: readonly GlassTabOption<T>[];
  ariaLabel?: string;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <GlassTabs
        aria-label={ariaLabel}
        size="sm"
        value={value}
        onValueChange={onChange}
        options={options}
        highlightClassName="bg-white/95 dark:bg-white/[0.24] shadow-[0_1px_6px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_1px_6px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.42)]"
        className="shrink-0 !p-[3px] !bg-slate-900/[0.05] dark:!bg-white/[0.08] border border-slate-900/[0.04] dark:border-white/[0.10]"
      />
    );
  }
  return (
    <div className="inline-flex bg-[var(--sp-surface)] border border-[var(--sp-border)] rounded-[5px] p-[2px] gap-[2px] shrink-0">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-2 py-1 text-[11px] rounded-[3px] border-0 cursor-pointer whitespace-nowrap font-mono ${
              active
                ? "bg-[var(--sp-bg)] text-[var(--sp-text)] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                : "bg-transparent text-[var(--sp-muted)] font-medium hover:text-[var(--sp-text)]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 右侧拉手：纯正 Apple Liquid Glass 水滴弯液面透镜（高清晰边缘折射 + 单一锐利镜面高光）。
 */
export function FloatingGlassPill({
  uiStyle,
  isLight,
  onClick,
  title,
  className = "",
  children,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  onClick: () => void;
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={`relative overflow-hidden border-0 bg-transparent cursor-pointer inline-flex items-center justify-center font-semibold transition-transform active:scale-[0.97] ${
          isLight
            ? "text-slate-900 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)]"
            : "text-white shadow-[0_14px_34px_-8px_rgba(0,0,0,0.52)]"
        } ${className}`}
      >
        <GlassCard
          material="clear"
          blur={6}
          tint={isLight ? 0.22 : 0.30}
          live={false}
          optics={{
            bendMode: "bezel",
            bendDepth: 0.72,
            refraction: 2.0,
            dispersion: 0.75,
            zoom: 1.05,
            frostMix: 0.12,
            rimShine: isLight ? 1.0 : 0.85,
            tintColor: isLight ? "#fafcff" : "#0b101d",
            borderColor: "#ffffff",
            borderAlpha: 0,
            borderWidth: 0,
            outlineColor: isLight ? "#0f172a" : "#000000",
            outlineAlpha: isLight ? 0.08 : 0.3,
            outlineWidth: 0.6,
            light: 0.28,
            cursorLight: false,
            mirror: 0,
            saturation: 1.9,
            shadow: 0,
          }}
          className="pointer-events-none !absolute inset-0 !rounded-l-2xl !rounded-r-none will-change-transform [transform:translateZ(0)]"
        />
        <span data-glass-skip="" className="relative z-10 inline-flex items-center justify-center">
          {children}
        </span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`border text-xs font-medium inline-flex items-center justify-center cursor-pointer shadow-[0_2px_10px_rgba(0,0,0,0.22)] ${
        isLight
          ? "border-[#d4d4d8] bg-white text-zinc-900 hover:bg-zinc-100"
          : "border-[#2c313d] bg-[#111318] text-zinc-100 hover:bg-[#181b22]"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function AdaptiveSwitch({
  uiStyle,
  isLight,
  checked,
  onChange,
  label,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <span className="inline-flex items-center">
        <Switch
          checked={checked}
          onChange={onChange}
          label={label ?? ""}
          size="sm"
          color="#0a84ff"
          theme={isLight ? "light" : "dark"}
        />
      </span>
    );
  }
  return (
    <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label && <span>{label}</span>}
    </label>
  );
}

export function AdaptiveCheckbox({
  uiStyle,
  isLight,
  checked,
  onChange,
  label,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <div
        className={`inline-flex items-center px-2.5 py-1 rounded-full border ${
          isLight
            ? "border-slate-900/[0.06] bg-white/[0.46]"
            : "border-white/[0.12] bg-white/[0.06]"
        }`}
      >
        <Checkbox
          checked={checked}
          onChange={onChange}
          label={label}
          size="sm"
          theme={isLight ? "light" : "dark"}
        />
      </div>
    );
  }
  return (
    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[var(--sp-border)] bg-[var(--sp-panel2)] text-xs cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function AdaptiveSelect({
  uiStyle,
  isLight,
  label,
  value,
  options,
  onChange,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  label: string;
  value: string;
  options: GlassSelectOption[];
  onChange: (v: string) => void;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <div className={isLight ? "sp-light" : "sp-dark"} data-theme={isLight ? "light" : "dark"}>
        <GlassSelect
          label={<span className="text-xs text-[var(--sp-muted)]">{label}</span>}
          value={value}
          options={options}
          onValueChange={(v) => {
            if (v !== null) onChange(v);
          }}
          className={`!w-full [&_button]:!h-9 [&_button]:!text-xs [&_button]:!px-3 [&_button]:!rounded-xl [&_button]:!font-medium [&_button]:!shadow-none ${
            isLight
              ? "[&_button]:!bg-white/[0.52] [&_button]:!border [&_button]:!border-slate-900/[0.08] [&_button]:!text-slate-900"
              : "[&_button]:!bg-white/[0.08] [&_button]:!border [&_button]:!border-white/[0.14] [&_button]:!text-zinc-100"
          }`}
        />
      </div>
    );
  }
  return (
    <div>
      <label className="block text-[var(--sp-muted)] mb-1 text-xs">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded border border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-text)] text-xs outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export { GlassPopover, GlassPopoverContent, GlassPopoverTitle, GlassPopoverTrigger };
