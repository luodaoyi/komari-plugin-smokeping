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
  className = "",
  style,
  children,
}: {
  uiStyle: UiStyle;
  isLight: boolean;
  live?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <GlassCard
        material="clear"
        blur={4}
        tint={isLight ? 0.82 : 0.72}
        live={live}
        optics={{
          tintColor: isLight ? "#ffffff" : "#181b22",
          borderColor: isLight ? "#000000" : "#ffffff",
          borderAlpha: isLight ? 0.1 : 0.28,
        }}
        className={`rounded-2xl overflow-hidden shadow-xl ${className}`}
        style={style}
      >
        {children}
      </GlassCard>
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
      <GlassCard
        material="clear"
        blur={3}
        tint={isLight ? 0.9 : 0.78}
        optics={
          active
            ? {
                tintColor: isLight ? "#ffffff" : "#14171f",
                borderColor: isLight ? "#18181b" : "#e4e4e7",
                borderAlpha: 0.9,
                borderWidth: 1.4,
              }
            : {
                tintColor: isLight ? "#ffffff" : "#14171f",
                borderColor: isLight ? "#000000" : "#ffffff",
                borderAlpha: isLight ? 0.1 : 0.22,
              }
        }
        className={`rounded-xl flex flex-col h-full overflow-hidden transition-shadow ${
          active ? "ring-1 ring-[var(--sp-accent)]" : ""
        } ${className}`}
      >
        {children}
      </GlassCard>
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
  onClick,
  title,
  className = "",
  children,
}: {
  uiStyle: UiStyle;
  onClick?: () => void;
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
        className={`h-7 px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${className}`}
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
      className={`h-7 px-2.5 rounded-[5px] border border-[var(--sp-border)] bg-[var(--sp-bg)] text-[var(--sp-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface)] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center ${className}`}
    >
      {children}
    </button>
  );
}

export function RangeSelector<T extends string>({
  uiStyle,
  value,
  onChange,
  options,
}: {
  uiStyle: UiStyle;
  value: T;
  onChange: (next: T) => void;
  options: readonly GlassTabOption<T>[];
}) {
  if (uiStyle === "liquid-glass") {
    return (
      <GlassTabs
        aria-label="时间范围"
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
