import { Link, useLocation } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const links = [
  { to: "/dashboard", label: "Monitor" },
  { to: "/evidence", label: "Evidence" },
  { to: "/summary", label: "Summary" },
] as const;

export function AppHeader() {
  const location = useLocation();
  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/70 border-b border-border">
      <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/">
          <Logo />
        </Link>
        <nav className="hidden md:flex items-center gap-1 bg-surface/60 border border-border rounded-md p-1">
          {links.map((l) => {
            const active = location.pathname.startsWith(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className={cn(
                  "px-4 py-1.5 text-xs font-mono uppercase tracking-[0.2em] rounded-sm transition-all",
                  active
                    ? "bg-primary/15 text-primary text-glow-cyan"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-surface/60 border border-border rounded-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--neon-green)] glow-green flicker" />
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
              System Online
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
