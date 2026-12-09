"use client";

import Image from "next/image";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** DocAsk chicken mark in brand blue (transparent PNG). Size comes from the caller's className, e.g. "size-6". */
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/docask-chicken.png"
      alt=""
      aria-hidden
      width={64}
      height={64}
      draggable={false}
      className={cn("shrink-0 select-none object-contain", className)}
    />
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  active?: boolean;
  size?: "sm" | "md";
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active, size = "md", className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "grid shrink-0 place-items-center rounded-xl transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
        size === "md" ? "size-9" : "size-7 rounded-lg",
        active
          ? "bg-brand-500/15 text-brand-600 dark:bg-brand-500/20 dark:text-brand-300"
          : "text-muted hover:bg-surface-2 hover:text-fg dark:hover:bg-white/5",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

/** Small outlined pill used in the composer toolbar. */
export const Chip = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }>(
  function Chip({ className, active, children, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
          active
            ? "border-brand-500/40 bg-brand-500/10 text-brand-700 dark:text-brand-200"
            : "border-line-strong bg-surface text-fg/85 hover:border-brand-500/40 hover:text-fg dark:bg-white/[0.03]",
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    );
  },
);

export function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-2 pb-1.5 pt-5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">{children}</span>
      {action}
    </div>
  );
}
