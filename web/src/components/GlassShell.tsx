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
 * 外壳容器：
 * - liquid-glass 模式采用低 tint 高折射 GlassCard (material="clear") 折射宿主页面，
 *   内容层标以 data-glass-skip="" 与之同级叠放，60 FPS 无重抓拍。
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
    const glassRadius = flushRight ? "rounded-l-2xl rounded-r-none" : "rounded-2xl";
    return (
      <div
        className={`relative ${glassRadius} overflow-hidden ${className}`}
        style={style}
      >
        <GlassCard
          material={clearBackdrop ? "clear" : "tinted"}
          blur={6}
          tint={isLight ? 0.14 : 0.24}
          live={live}
          optics={{
            tintColor: isLight ? "#ffffff" : "#101622",
            borderColor: "#ffffff",
            borderAlpha: isLight ? 0.78 : 0.32,
            borderWidth: 1.2,
            refraction: 1.45,
            bendDepth: 0.85,
            bendCurve: 10,
            dispersion: 0.35,
            light: 0.32,
            cursorLight: false,
            mirror: 0,
            saturation: 1.75,
          }}
          className={`pointer-events-none !absolute inset-0 ${glassRadius} will-change-transform [transform:translateZ(0)] ${
            clearBackdrop
              ? ""
              : isLight
              ? "bg-white/28 border border-white/75"
              : "bg-[#101622]/42 border border-white/18"
          }`}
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
 * - liquid-glass 模式采用高透薄层 + 镜面高光描边 + 透明 Canvas 绘图区，
 *   配合外层低 tint 折射背景真正实现晶莹液态玻璃穿透感，同时保持 60 FPS。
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
        className={`rounded-2xl flex flex-col h-full overflow-hidden border transition-shadow ${
          isLight
            ? "bg-white/[0.18] border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),inset_0_-1px_0_rgba(255,255,255,0.28),0_4px_16px_rgba(15,23,42,0.06)]"
            : "bg-white/[0.05] border-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(255,255,255,0.06),0_8px_24px_rgba(0,0,0,0.3)]"
        } ${active ? "ring-1.5 ring-[var(--sp-accent)]" : ""} ${className}`}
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
 * 真实 WebGL2 GlassButton（liquid-glass 模式下全部使用真实折射玻璃按钮，classic 下使用经典按钮）。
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
      ? "bg-blue-500/85 text-white border border-blue-300/60"
      : isLight
      ? "bg-white/38 text-neutral-900 border border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
      : "bg-white/[0.12] text-zinc-100 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]";
    return (
      <GlassButton
        type={type}
        size="sm"
        material="tinted"
        pull={false}
        onClick={onClick}
        title={title}
        className={`!h-7 !px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${toneCls} ${className}`}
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
      ? "bg-white/38 text-neutral-900 border border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
      : "bg-white/[0.12] text-zinc-100 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]";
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
        highlightClassName="bg-white/75 dark:bg-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
        className="shrink-0 !bg-white/22 dark:!bg-white/[0.08] border border-white/55 dark:border-white/15"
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
      <GlassButton
        size="sm"
        material="clear"
        tint={isLight ? 0.14 : 0.2}
        pull={false}
        onClick={onClick}
        title={title}
        className={`font-semibold shadow-lg ${className}`}
      >
        {children}
      </GlassButton>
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
      <div
        className={`inline-flex items-center rounded-full ring-1 ring-black/15 dark:ring-white/25 ${
          label ? "px-2.5 py-1" : "p-[1px]"
        } ${
          checked ? "" : isLight ? "bg-black/[0.12]" : "bg-white/[0.12]"
        }`}
      >
        <Switch
          checked={checked}
          onChange={onChange}
          label={label ?? ""}
          size="sm"
          theme={isLight ? "light" : "dark"}
        />
      </div>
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
        className={`inline-flex items-center px-2.5 py-1 rounded-xl border ${
          isLight ? "border-white/65 bg-white/25" : "border-white/15 bg-white/[0.06]"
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
          className="!w-full [&_button]:!h-8 [&_button]:!text-xs [&_button]:!px-3"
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
