export function Logo({ size = 32 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="drop-shadow-[0_0_8px_var(--cyan)]">
        <defs>
          <linearGradient id="shieldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--cyan)" />
            <stop offset="100%" stopColor="var(--neon-yellow)" />
          </linearGradient>
        </defs>
        <path d="M24 3 L42 10 V24 C42 35 34 42 24 45 C14 42 6 35 6 24 V10 Z"
          stroke="url(#shieldGrad)" strokeWidth="2" fill="oklch(0.20 0.04 220 / 0.4)" />
        <circle cx="24" cy="22" r="4" stroke="var(--cyan)" strokeWidth="1.5" fill="none" />
        <path d="M24 14 V18 M24 26 V32 M16 22 H20 M28 22 H32" stroke="var(--cyan)" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="16" cy="22" r="1.5" fill="var(--neon-yellow)" />
        <circle cx="32" cy="22" r="1.5" fill="var(--neon-yellow)" />
        <circle cx="24" cy="14" r="1.5" fill="var(--neon-yellow)" />
        <circle cx="24" cy="32" r="1.5" fill="var(--neon-yellow)" />
      </svg>
      <div className="leading-none">
        <div className="font-display font-bold text-lg tracking-widest text-glow-cyan">EXAMRISK</div>
        <div className="text-[9px] font-mono text-muted-foreground tracking-[0.2em] uppercase">AI Proctoring</div>
      </div>
    </div>
  );
}
