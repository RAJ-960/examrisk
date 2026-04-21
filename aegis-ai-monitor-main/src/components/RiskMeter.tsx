export function RiskMeter({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const level = clamped < 35 ? "normal" : clamped < 70 ? "warning" : "critical";
  const color =
    level === "normal" ? "var(--neon-green)" : level === "warning" ? "var(--neon-yellow)" : "var(--neon-red)";
  const label = level === "normal" ? "NORMAL" : level === "warning" ? "WARNING" : "SUSPICIOUS";

  return (
    <div className="relative flex items-center justify-center w-full aspect-square max-w-[280px] mx-auto">
      <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90">
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="110" cy="110" r={radius} stroke="var(--border)" strokeWidth="2" fill="none" />
        <circle cx="110" cy="110" r={radius - 12} stroke="var(--border)" strokeWidth="1" fill="none" strokeDasharray="2 4" opacity="0.5" />
        <circle
          cx="110"
          cy="110"
          r={radius}
          stroke={color}
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          filter="url(#glow)"
          style={{ transition: "stroke-dashoffset 0.6s ease, stroke 0.4s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[10px] font-mono tracking-[0.3em] text-muted-foreground">RISK SCORE</div>
        <div
          className="font-display font-black text-6xl tabular-nums mt-1"
          style={{ color, textShadow: `0 0 20px ${color}` }}
        >
          {clamped.toFixed(0)}
        </div>
        <div className="text-xs font-mono text-muted-foreground">/ 100</div>
        <div
          className="mt-3 px-3 py-1 rounded-sm border text-[10px] font-display font-bold tracking-[0.25em]"
          style={{ color, borderColor: color, background: `color-mix(in oklab, ${color} 12%, transparent)` }}
        >
          {label}
        </div>
      </div>
    </div>
  );
}
