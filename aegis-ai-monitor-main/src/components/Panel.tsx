import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function Panel({
  title,
  children,
  className,
  accent = "cyan",
  right,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  accent?: "cyan" | "yellow" | "red" | "green";
  right?: ReactNode;
}) {
  const accentColor = {
    cyan: "var(--cyan)",
    yellow: "var(--neon-yellow)",
    red: "var(--neon-red)",
    green: "var(--neon-green)",
  }[accent];

  return (
    <div
      className={cn(
        "relative bg-card/60 backdrop-blur-sm border border-border rounded-md overflow-hidden",
        className,
      )}
      style={{ boxShadow: `inset 0 1px 0 oklch(1 0 0 / 0.04)` }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-px opacity-60"
        style={{ background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)` }}
      />
      {title && (
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface/50">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: accentColor, boxShadow: `0 0 8px ${accentColor}` }} />
            <h3 className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground">{title}</h3>
          </div>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}
