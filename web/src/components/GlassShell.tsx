import React from "react";
import {
  GlassButton,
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
 * Apple Liquid Glass 外壳容器：
 * - 悬浮抽屉 (clearBackdrop=true)：采用 WebGL2 真实弯曲倒角折射 `bendMode: "bezel"` +
 *   7 采样色散 + 双角斜向镜面边缘光 `rimShine` + FROST_PASS 3× 降采样两遍模糊，
 *   配合 `cursorLight: false, mirror: 0` 与 `data-glass-skip=""` 实现 60 FPS 零重抓拍。
 * - 独立页面 (clearBackdrop=false)：采用纯 GPU 合成的 `.sp-lg-surface` + 双角各向异性
 *   `.sp-lg-rim` 高光环，零额外 WebGL2 上下文开销，全浏览器一致晶莹质感。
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
    const glassRadius = flushRight ? "rounded-l-[22px] rounded-r-none" : "rounded-[22px]";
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
            ? "shadow-[0_24px_64px_-16px_rgba(15,23,42,0.22),0_0_0_0.5px_rgba(15,23,42,0.08)]"
            : "shadow-[0_28px_72px_-16px_rgba(0,0,0,0.62),0_0_0_0.5px_rgba(0,0,0,0.52)]"
        } ${className}`}
        style={style}
      >
        <GlassCard
          material="clear"
          blur={14}
          tint={isLight ? 0.50 : 0.58}
          live={live}
          optics={{
            bendMode: "bezel",
            bendDepth: 0.16,
            refraction: 1.5,
            dispersion: 0.42,
            zoom: 1.0,
            rimShine: isLight ? 0.88 : 0.65,
            tintColor: isLight ? "#f6f9ff" : "#0b1120",
            borderColor: "#ffffff",
            borderAlpha: isLight ? 0.42 : 0.22,
            borderWidth: 0.65,
            outlineColor: isLight ? "#0f172a" : "#000000",
            outlineAlpha: isLight ? 0.06 : 0.34,
            outlineWidth: 0.5,
            light: 0.28,
            cursorLight: false,
            mirror: 0,
            saturation: 1.28,
            shadow: 0,
          }}
          className={`pointer-events-none !absolute inset-0 ${glassRadius} will-change-transform [transform:translateZ(0)]`}
        />
        <div
          aria-hidden="true"
          className={`sp-lg-rim pointer-events-none absolute inset-0 ${glassRadius} z-[5]`}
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
 * 图表卡片容器：
 * - liquid-glass 模式采用低遮蔽高透分层 + 各向异性双角高光环 `.sp-lg-rim` + 透明 Canvas 绘图区，
 *   让背景层次自然透射出来，彻底告别平白/平黑不透明卡片。
 */
export function CardShell({
  uiStyle,
  isLight: _isLight,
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
        className={`sp-lg-card sp-lg-rim rounded-[20px] flex flex-col h-full overflow-hidden transition-shadow ${
          active ? "ring-[1.5px] ring-[#0a84ff]/80" : ""
        } ${className}`}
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
 * 统一 Apple Liquid Glass 玻璃按钮（WebGL2 GlassButton / 经典按钮自适应）。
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
    // GlassLayer material="tinted" 读取 solid backgroundColor（不读 linear-gradient），
    // 因此必须使用纯净的 Tailwind bg-* 色值，WebGL2 才能渲染出真实边缘高光与折射（ready=true）。
    const toneCls = active
      ? "bg-[#007aff]/88 hover:bg-[#007aff]/95 text-white border border-white/35"
      : isLight
      ? "bg-white/62 hover:bg-white/80 text-slate-900 border border-white/82"
      : "bg-white/[0.11] hover:bg-white/[0.18] text-white/95 border border-white/[0.20]";
    return (
      <GlassButton
        type={type}
        size="sm"
        material="tinted"
        pull={false}
        onClick={onClick}
        title={title}
        className={`!h-7 !px-3 text-xs font-medium whitespace-nowrap shrink-0 ${toneCls} ${className}`}
      >
        {children}
      </GlassButton>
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
      ? "bg-white/62 hover:bg-white/80 text-slate-900 border border-white/82"
      : "bg-white/[0.11] hover:bg-white/[0.18] text-white/95 border border-white/[0.20]";
    return (
      <GlassButton
        asChild
        size="sm"
        material="tinted"
        pull={false}
        className={`!h-7 !px-3 text-xs font-medium whitespace-nowrap shrink-0 no-underline ${toneCls} ${className}`}
      >
        <a href={href} target={target} rel={rel}>
          {children}
        </a>
      </GlassButton>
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
        highlightClassName="bg-white/95 dark:bg-white/[0.24] border border-white/80 dark:border-white/[0.26] shadow-[0_2px_10px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.44)]"
        className="shrink-0 !p-[3.5px] !bg-slate-900/[0.065] dark:!bg-white/[0.085] border border-white/60 dark:border-white/[0.16] shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.28)]"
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
 * 右侧拉手胶囊：真实弯曲透镜折射 (`bendMode: "bezel"`) + 双角高光边，
 * 呈现晶莹水滴状 Apple Liquid Glass 质感。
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
            ? "text-slate-900 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.2),0_0_0_0.5px_rgba(15,23,42,0.08)]"
            : "text-white shadow-[0_14px_34px_-8px_rgba(0,0,0,0.56),0_0_0_0.5px_rgba(0,0,0,0.48)]"
        } ${className}`}
      >
        <GlassCard
          material="clear"
          blur={4}
          tint={isLight ? 0.24 : 0.30}
          live={false}
          optics={{
            bendMode: "bezel",
            bendDepth: 0.65,
            refraction: 1.55,
            dispersion: 0.62,
            zoom: 1.04,
            rimShine: isLight ? 0.96 : 0.78,
            tintColor: isLight ? "#f5f8ff" : "#0b101d",
            borderColor: "#ffffff",
            borderAlpha: isLight ? 0.42 : 0.24,
            borderWidth: 0.6,
            outlineColor: isLight ? "#0f172a" : "#000000",
            outlineAlpha: isLight ? 0.06 : 0.26,
            outlineWidth: 0.5,
            light: 0.38,
            cursorLight: false,
            mirror: 0,
            saturation: 1.75,
            shadow: 0,
          }}
          className="pointer-events-none !absolute inset-0 !rounded-l-2xl !rounded-r-none will-change-transform [transform:translateZ(0)]"
        />
        <span
          aria-hidden="true"
          className="sp-lg-rim pointer-events-none absolute inset-0 !rounded-l-2xl !rounded-r-none z-[5]"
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
      <div className="sp-lg-pill inline-flex items-center px-2.5 py-1 rounded-xl">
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
              ? "[&_button]:!bg-white/[0.46] [&_button]:!border [&_button]:!border-white/85 [&_button]:!text-slate-900"
              : "[&_button]:!bg-white/[0.07] [&_button]:!border [&_button]:!border-white/[0.16] [&_button]:!text-zinc-100"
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
