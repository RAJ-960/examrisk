import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Panel } from "@/components/Panel";

export const Route = createFileRoute("/evidence")({
  head: () => ({
    meta: [
      { title: "Evidence Vault — ExamRisk" },
      { name: "description", content: "Captured evidence images from AI proctoring sessions." },
      { property: "og:title", content: "ExamRisk Evidence Vault" },
      { property: "og:description", content: "Browse captured proctoring evidence with risk filters." },
    ],
  }),
  component: EvidencePage,
});

type Evidence = {
  id: string;
  type: string;
  level: "warn" | "critical";
  time: string;
  hue: number;
};

const EVENT_TYPES = ["Phone Detected", "Multiple Faces", "Tab Switched", "Looking Away", "Audio Anomaly", "No Face"];

function EvidencePage() {
  const items = useMemo<Evidence[]>(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        id: `EV-${String(1000 + i)}`,
        type: EVENT_TYPES[i % EVENT_TYPES.length],
        level: i % 3 === 0 ? "critical" : "warn",
        time: `${10 + Math.floor(i / 6)}:${String((i * 7) % 60).padStart(2, "0")}:${String((i * 13) % 60).padStart(2, "0")}`,
        hue: (i * 37) % 360,
      })),
    [],
  );

  const [filter, setFilter] = useState<"all" | "warn" | "critical">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [open, setOpen] = useState<Evidence | null>(null);

  const filtered = items.filter(
    (i) => (filter === "all" || i.level === filter) && (typeFilter === "all" || i.type === typeFilter),
  );

  return (
    <div className="min-h-screen">
      <AppHeader />

      <div className="max-w-[1600px] mx-auto px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-[10px] font-mono tracking-[0.3em] text-[var(--cyan)] uppercase">// admin_mode</div>
            <h1 className="font-display text-3xl font-black mt-1">EVIDENCE VAULT</h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">
              {filtered.length} captures · encrypted at rest · GET /get-evidence
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <FilterGroup
              label="Risk"
              value={filter}
              onChange={(v) => setFilter(v as "all" | "warn" | "critical")}
              options={[
                { v: "all", l: "All" },
                { v: "warn", l: "Warning" },
                { v: "critical", l: "Critical" },
              ]}
            />
            <FilterGroup
              label="Event"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[{ v: "all", l: "All" }, ...EVENT_TYPES.map((t) => ({ v: t, l: t }))]}
            />
          </div>
        </div>

        <Panel title="Captured Evidence" accent="yellow">
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {filtered.map((e) => {
              const c = e.level === "critical" ? "var(--neon-red)" : "var(--neon-yellow)";
              return (
                <button
                  key={e.id}
                  onClick={() => setOpen(e)}
                  className="group text-left bg-surface/60 border rounded-sm overflow-hidden transition hover:scale-[1.02] hover:z-10"
                  style={{ borderColor: `color-mix(in oklab, ${c} 50%, transparent)` }}
                >
                  <div
                    className="aspect-video relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, oklch(0.3 0.05 ${e.hue}) 0%, oklch(0.15 0.04 ${e.hue + 40}) 100%)`,
                    }}
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,oklch(0.5_0.08_220/0.3),transparent_60%)]" />
                    {/* fake face box */}
                    <div
                      className="absolute border-2 rounded-sm"
                      style={{
                        left: "30%",
                        top: "20%",
                        width: "40%",
                        height: "55%",
                        borderColor: c,
                        boxShadow: `0 0 8px ${c}`,
                      }}
                    />
                    <div
                      className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[8px] font-mono rounded-sm"
                      style={{ background: "rgba(0,0,0,0.7)", color: c }}
                    >
                      {e.id}
                    </div>
                    <div className="absolute bottom-1.5 right-1.5 text-[8px] font-mono text-white/80 bg-black/60 px-1.5 py-0.5 rounded-sm">
                      {e.time}
                    </div>
                  </div>
                  <div className="p-2.5 border-t border-border">
                    <div className="font-display text-xs tracking-wider truncate" style={{ color: c }}>
                      {e.type}
                    </div>
                    <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-muted-foreground mt-0.5">
                      {e.level}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-6"
          onClick={() => setOpen(null)}
        >
          <div
            className="max-w-3xl w-full bg-card border border-border rounded-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-5 py-3 border-b border-border">
              <div className="font-display tracking-wider text-sm">{open.id} · {open.type}</div>
              <button
                onClick={() => setOpen(null)}
                className="text-muted-foreground hover:text-foreground text-xl leading-none"
              >
                ×
              </button>
            </div>
            <div
              className="aspect-video relative scanline"
              style={{
                background: `linear-gradient(135deg, oklch(0.3 0.05 ${open.hue}) 0%, oklch(0.12 0.03 ${open.hue + 40}) 100%)`,
              }}
            >
              <div
                className="absolute border-2 rounded-sm"
                style={{
                  left: "30%",
                  top: "22%",
                  width: "40%",
                  height: "52%",
                  borderColor: open.level === "critical" ? "var(--neon-red)" : "var(--neon-yellow)",
                  boxShadow: `0 0 16px ${open.level === "critical" ? "var(--neon-red)" : "var(--neon-yellow)"}`,
                }}
              />
            </div>
            <div className="grid grid-cols-3 gap-px bg-border">
              <Meta label="Captured" value={open.time} />
              <Meta label="Severity" value={open.level} />
              <Meta label="Hash" value="0x9f4a…b2e1" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-muted-foreground">{label}</div>
      <div className="font-display text-sm tracking-wider mt-0.5">{value}</div>
    </div>
  );
}

function FilterGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { v: T; l: string }[];
}) {
  return (
    <div>
      <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-muted-foreground mb-1">{label}</div>
      <div className="flex flex-wrap gap-1 bg-surface/60 border border-border rounded-sm p-1">
        {options.map((o) => (
          <button
            key={o.v}
            onClick={() => onChange(o.v)}
            className={`px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.15em] rounded-sm transition ${value === o.v ? "bg-primary/15 text-[var(--cyan)]" : "text-muted-foreground hover:text-foreground"
              }`}
          >
            {o.l}
          </button>
        ))}
      </div>
    </div>
  );
}
