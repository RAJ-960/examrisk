import type { ReactNode } from "react";

type Status = "ok" | "warn" | "bad" | "idle";

export function StatusPill({
  icon,
  label,
  value,
  status,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  status: Status;
}) {
  const color =
    status === "ok"
      ? "var(--neon-green)"
      : status === "warn"
        ? "var(--neon-yellow)"
        : status === "bad"
          ? "var(--neon-red)"
          : "var(--muted-foreground)";

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 bg-surface/60 border border-border rounded-md relative overflow-hidden group"
      style={{ borderLeft: `2px solid ${color}` }}
    >
      <div
        className="w-9 h-9 rounded-md flex items-center justify-center shrink-0"
        style={{
          color,
          background: `color-mix(in oklab, ${color} 10%, transparent)`,
          border: `1px solid color-mix(in oklab, ${color} 30%, transparent)`,
        }}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
        <div className="text-sm font-display font-semibold truncate" style={{ color }}>
          {value}
        </div>
      </div>
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ background: color, boxShadow: `0 0 8px ${color}` }}
      />
    </div>
  );
}
