import React from "react";
import { GlassButton, GlassCard, GlassStyles, GlassTabs, type GlassTabOption } from "./liquid-glass";
import type { UiStyle } from "../shared/types";

export function GlassEngineRoot({ uiStyle }: { uiStyle: UiStyle }) {
  if (uiStyle !== "liquid-glass") return null;
  return <GlassStyles />;
}

/**
 * 外壳容器：
 * - liquid-glass 模式采用独立背景层 GlassCard (material="clear") 折射宿主页面，
 *   内容层标以 data-glass-skip="" 与之同级叠放，彻底避免内部滚动触发全页 4000+ DOM 节点重抓拍。
 */
export function SurfaceShell({
  uiStyle,
  isLight,
  live = false,
  clearBackdrop = true,
  className = "",
  style,
  children,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  live?: boolean;
  clearBackdrop?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <div
        className={`relative rounded-2xl overflow-hidden shadow-[0_20px_56px_rgba(15,23,42,0.22)] ${className}`}
        style={style}
      >
        <GlassCard
          material={clearBackdrop ? "clear" : "tinted"}
          blur={12}
          tint={isLight ? 0.36 : 0.4}
          live={live}
          optics={{
            tintColor: isLight ? "#ffffff" : "#111622",
            borderColor: "#ffffff",
            borderAlpha: isLight ? 0.72 : 0.28,
            borderWidth: 1.15,
            refraction: 1.25,
            dispersion: 0.2,
            saturation: 1.65,
          }}
          className={`pointer-events-none !absolute inset-0 rounded-2xl ${
            clearBackdrop
              ? ""
              : isLight
              ? "bg-white/44 border border-white/75"
              : "bg-[#111622]/54 border border-white/18"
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
      className={`rounded-md border border-[var(--sp-border)] bg-[var(--sp-bg)] shadow-[0_8px_24px_rgba(0,0,0,0.22)] overflow-hidden ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

/**
 * 图表卡片容器：
 * - liquid-glass 模式采用 Apple Liquid Glass 通透薄层 + 镜面高光描边 + 透明 Canvas 绘图区，
 *   无需额外 DOM 抓拍即可在 60 FPS 下透出外层折射光影。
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
        className={`rounded-2xl flex flex-col h-full overflow-hidden border transition-shadow ${
          isLight
            ? "bg-gradient-to-b from-white/56 via-white/36 to-white/46 border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),inset_0_-1px_0_rgba(255,255,255,0.35),0_4px_18px_rgba(15,23,42,0.06)]"
            : "bg-gradient-to-b from-white/[0.11] via-white/[0.05] to-white/[0.08] border-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(255,255,255,0.06),0_8px_24px_rgba(0,0,0,0.3)]"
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
 * 轻盈通透玻璃按钮：
 * - liquid-glass 下采用纯净高光玻璃胶囊样式（无厚重灰阶投影），保留物理按压弹性反馈。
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
      ? "bg-blue-500/85 text-white border border-blue-300/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_8px_rgba(59,130,246,0.28)]"
      : isLight
      ? "bg-white/62 text-neutral-900 border border-white/85 hover:bg-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_4px_rgba(15,23,42,0.06)]"
      : "bg-white/[0.11] text-zinc-100 border border-white/[0.18] hover:bg-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]";
    return (
      <button
        type={type}
        onClick={onClick}
        title={title}
        className={`h-7 px-2.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center transition-all active:scale-[0.96] ${toneCls} ${className}`}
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
      ? "bg-white/62 text-neutral-900 border border-white/85 hover:bg-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_4px_rgba(15,23,42,0.06)]"
      : "bg-white/[0.11] text-zinc-100 border border-white/[0.18] hover:bg-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]";
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        className={`h-7 px-3 rounded-full text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center justify-center no-underline transition-all active:scale-[0.96] ${toneCls} ${className}`}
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
        className="shrink-0 !bg-black/[0.05] dark:!bg-white/[0.09] border border-white/50 dark:border-white/15"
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
