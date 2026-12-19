import React from "react";
import { GlassButton, GlassCard, GlassStyles, GlassTabs, type GlassTabOption } from "./liquid-glass";
import type { UiStyle } from "../shared/types";

export function GlassEngineRoot({ uiStyle }: { uiStyle: UiStyle }) {
  if (uiStyle !== "liquid-glass") return null;
  return <GlassStyles />;
}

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
        className={`relative rounded-2xl overflow-hidden shadow-[0_18px_48px_rgba(0,0,0,0.22)] ${className}`}
        style={style}
      >
        <GlassCard
          material={clearBackdrop ? "clear" : "tinted"}
          blur={7}
          tint={isLight ? 0.56 : 0.48}
          live={live}
          optics={{
            tintColor: isLight ? "#ffffff" : "#141821",
            borderColor: "#ffffff",
            borderAlpha: isLight ? 0.55 : 0.24,
            borderWidth: 1.1,
          }}
          className={`pointer-events-none !absolute inset-0 rounded-2xl ${
            clearBackdrop ? "" : isLight ? "bg-white/68" : "bg-[#141821]/70"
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
        className={`rounded-xl flex flex-col h-full overflow-hidden border transition-shadow ${
          isLight
            ? "bg-white/78 border-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_4px_14px_rgba(0,0,0,0.05)]"
            : "bg-[#12161f]/78 border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_18px_rgba(0,0,0,0.24)]"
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
      ? "bg-blue-500/85 text-white border border-blue-400/50"
      : isLight
      ? "bg-black/[0.06] text-neutral-900 border border-black/10 hover:bg-black/[0.1]"
      : "bg-white/[0.12] text-zinc-100 border border-white/15 hover:bg-white/[0.18]";
    return (
      <GlassButton
        type={type}
        size="sm"
        material="tinted"
        pull={false}
        onClick={onClick}
        title={title}
        className={`h-7 px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${toneCls} ${className}`}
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
      ? "bg-black/[0.06] text-neutral-900 border border-black/10 hover:bg-black/[0.1]"
      : "bg-white/[0.12] text-zinc-100 border border-white/15 hover:bg-white/[0.18]";
    return (
      <GlassButton
        asChild
        size="sm"
        material="tinted"
        pull={false}
        className={`h-7 px-2.5 text-xs font-medium whitespace-nowrap shrink-0 no-underline ${toneCls} ${className}`}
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
        className="shrink-0"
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
