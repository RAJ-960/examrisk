import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Panel } from "@/components/Panel";

export const Route = createFileRoute("/summary")({
  head: () => ({
    meta: [
      { title: "Exam Summary — ExamRisk" },
      { name: "description", content: "Final risk assessment, timeline and downloadable proctoring report." },
      { property: "og:title", content: "ExamRisk Session Summary" },
      { property: "og:description", content: "Risk timeline, event breakdown and downloadable PDF report." },
    ],
  }),
  component: SummaryPage,
});

function SummaryPage() {
  const finalScore = 47;
  const points = useMemo(() => {
    const arr: number[] = [];
    let v = 12;
    for (let i = 0; i < 60; i++) {
      v += (Math.random() - 0.45) * 14;
      v = Math.max(2, Math.min(95, v));
      arr.push(v);
    }
    return arr;
  }, []);

  const w = 800, h = 220;
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${(i / (points.length - 1)) * w} ${h - (p / 100) * h}`)
    .join(" ");
  const area = `${path} L ${w} ${h} L 0 ${h} Z`;

  const events = [
    { time: "00:04:12", type: "Looking left", level: "warn" },
    { time: "00:09:48", type: "Tab switched", level: "critical" },
    { time: "00:14:02", type: "Phone detected", level: "critical" },
    { time: "00:22:31", type: "Multiple faces", level: "critical" },
    { time: "00:31:09", type: "Audio anomaly", level: "warn" },
    { time: "00:38:55", type: "Looking away", level: "warn" },
    { time: "00:42:17", type: "Posture restored", level: "info" },
  ] as const;

  const level = finalScore < 35 ? "Normal" : finalScore < 70 ? "Moderate" : "High";
  const color = finalScore < 35 ? "var(--neon-green)" : finalScore < 70 ? "var(--neon-yellow)" : "var(--neon-red)";

  return (
    <div className="min-h-screen">
      <AppHeader />
      <div className="max-w-[1600px] mx-auto px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[10px] font-mono tracking-[0.3em] text-[var(--cyan)] uppercase">// session_complete</div>
            <h1 className="font-display text-3xl font-black mt-1">EXAM SUMMARY</h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">CS-401 · ALEX MORGAN · 2025-04-17</p>
          </div>
          <button className="px-5 py-2.5 font-display tracking-[0.25em] text-xs font-bold border rounded-sm bg-[var(--cyan)]/10 border-[var(--cyan)]/50 text-[var(--cyan)] hover:glow-cyan transition">
            ⤓ DOWNLOAD PDF REPORT
          </button>
        </div>

        <div className="grid lg:grid-cols-4 gap-4">
          <StatCard label="Final Risk" value={`${finalScore}`} sub={`/ 100 · ${level}`} color={color} />
          <StatCard label="Duration" value="42:18" sub="of 45:00" color="var(--cyan)" />
          <StatCard label="Events Logged" value="127" sub="14 critical" color="var(--neon-yellow)" />
          <StatCard label="Integrity" value="83%" sub="confidence" color="var(--neon-green)" />
        </div>

        <Panel title="Risk Timeline" accent="cyan">
          <div className="p-5">
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" preserveAspectRatio="none">
              <defs>
                <linearGradient id="ar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--cyan)" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, 35, 70, 100].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={h - (y / 100) * h}
                  x2={w}
                  y2={h - (y / 100) * h}
                  stroke="var(--border)"
                  strokeDasharray="2 4"
                />
              ))}
              <path d={area} fill="url(#ar)" />
              <path d={path} stroke="var(--cyan)" strokeWidth="2" fill="none" filter="drop-shadow(0 0 6px var(--cyan))" />
            </svg>
            <div className="flex justify-between text-[9px] font-mono text-muted-foreground tracking-[0.2em] mt-2 uppercase">
              <span>00:00</span>
              <span>15:00</span>
              <span>30:00</span>
              <span>42:18</span>
            </div>
          </div>
        </Panel>

        <div className="grid lg:grid-cols-2 gap-5">
          <Panel title="Event Summary" accent="yellow">
            <div className="divide-y divide-border">
              {events.map((e, i) => {
                const c =
                  e.level === "info"
                    ? "var(--neon-green)"
                    : e.level === "warn"
                      ? "var(--neon-yellow)"
                      : "var(--neon-red)";
                return (
                  <div key={i} className="px-4 py-3 flex items-center gap-4 hover:bg-surface/40">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{e.time}</span>
                    <span className="flex-1 font-mono text-sm" style={{ color: c }}>
                      {e.type}
                    </span>
                    <span
                      className="text-[9px] font-display tracking-[0.25em] uppercase px-2 py-0.5 rounded-sm border"
                      style={{ color: c, borderColor: c }}
                    >
                      {e.level}
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="Event Breakdown" accent="red">
            <div className="p-5 space-y-3">
              {[
                { l: "Looking Away", v: 38, c: "var(--neon-yellow)" },
                { l: "Tab Switches", v: 12, c: "var(--neon-red)" },
                { l: "Phone Detected", v: 4, c: "var(--neon-red)" },
                { l: "Multiple Faces", v: 2, c: "var(--neon-red)" },
                { l: "Audio Anomalies", v: 21, c: "var(--neon-yellow)" },
                { l: "Posture Drift", v: 50, c: "var(--cyan)" },
              ].map((b) => (
                <div key={b.l}>
                  <div className="flex justify-between text-[10px] font-mono uppercase tracking-[0.2em] mb-1">
                    <span className="text-muted-foreground">{b.l}</span>
                    <span style={{ color: b.c }}>{b.v}</span>
                  </div>
                  <div className="h-2 bg-surface rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, b.v * 2)}%`,
                        background: b.c,
                        boxShadow: `0 0 8px ${b.c}`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <div
      className="relative bg-card/70 border rounded-md p-5 overflow-hidden"
      style={{ borderColor: `color-mix(in oklab, ${color} 30%, var(--border))` }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
      />
      <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground">{label}</div>
      <div className="font-display font-black text-4xl mt-1 tabular-nums" style={{ color, textShadow: `0 0 16px ${color}` }}>
        {value}
      </div>
      <div className="text-[10px] font-mono text-muted-foreground tracking-wider mt-1 uppercase">{sub}</div>
    </div>
  );
}
