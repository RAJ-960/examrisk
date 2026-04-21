import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { WebcamFeed } from "@/components/WebcamFeed";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ExamRisk — AI-Powered Secure Online Examination" },
      { name: "description", content: "Login and identity verification for the ExamRisk AI proctoring platform." },
      { property: "og:title", content: "ExamRisk — AI-Powered Secure Online Examination" },
      { property: "og:description", content: "Real-time AI proctoring with face verification, risk scoring and evidence capture." },
    ],
  }),
  component: LoginPage,
});

type Status = "idle" | "scanning" | "detected" | "verified" | "mismatch";

function LoginPage() {
  const navigate = useNavigate();
  const [studentId, setStudentId] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (status !== "scanning") return;

    // Natively capture frame from the child component's active video track
    const video = document.querySelector("video");
    if (!video) {
      setStatus("mismatch");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const b64 = canvas.toDataURL("image/jpeg", 0.5);

    // Call Python API
    (async () => {
      try {
        setStatus("detected");
        const res = await fetch("http://localhost:8000/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ student_id: studentId, image_base64: b64 })
        });
        if (res.ok) {
          const data = await res.json();
          localStorage.setItem("examrisk_candidate_name", data.name || "CANDIDATE");
          localStorage.setItem("examrisk_role", data.role || "student");
          setStatus("verified");
        } else {
          setStatus("mismatch");
        }
      } catch (err) {
        setStatus("mismatch");
      }
    })();
  }, [status, studentId]);

  const statusMeta = {
    idle: { color: "var(--muted-foreground)", text: "AWAITING SCAN" },
    scanning: { color: "var(--cyan)", text: "ANALYZING BIOMETRICS…" },
    detected: { color: "var(--neon-yellow)", text: "FACE DETECTED" },
    verified: { color: "var(--neon-green)", text: "IDENTITY VERIFIED" },
    mismatch: { color: "var(--neon-red)", text: "FACE MISMATCH" },
  }[status];

  return (
    <main className="min-h-screen flex flex-col">
      <header className="px-6 py-5 border-b border-border bg-background/60 backdrop-blur">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <Logo />
          <div className="flex gap-4">
            <button
              onClick={(e) => {
                e.preventDefault();
                navigate({ to: "/admin-login" });
              }}
              className="hidden sm:flex items-center px-4 py-1.5 bg-indigo-500/10 text-indigo-400 text-[10px] font-mono uppercase tracking-widest border border-indigo-500/30 hover:bg-indigo-500/30 transition-colors rounded-sm"
            >
              Admin Portal
            </button>
            {/* <button
              onClick={async (e) => {
                e.preventDefault();
                const role = typeof window !== "undefined" ? localStorage.getItem("examrisk_role") : null;
                if (role === "teacher") {
                  navigate({ to: "/teacher" });
                  return;
                }

                const instructorId = prompt("🔑 Instructor Auth Bypass\n\nEnter your Teacher ID to access the Admin Console:");
                if (!instructorId) return;

                try {
                  const res = await fetch(`http://localhost:8000/api/teacher/verify/${instructorId}`);
                  if (res.ok) {
                    localStorage.setItem("examrisk_role", "teacher");
                    localStorage.setItem("examrisk_candidate_id", instructorId);
                    navigate({ to: "/teacher" });
                  } else {
                    alert("Authentication Failed: Invalid Instructor ID or missing privileges.");
                  }
                } catch (err) {
                  alert("Server error. Please ensure the backend is running.");
                }
              }}
              className="hidden sm:flex items-center px-4 py-1.5 bg-[var(--cyan)]/10 text-[var(--cyan)] text-[10px] font-mono uppercase tracking-widest border border-[var(--cyan)]/30 hover:bg-[var(--cyan)]/30 transition-colors rounded-sm"
            >
              Instructor Console
            </button> */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-surface/60 border border-border rounded-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--neon-green)] glow-green flicker" />
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">Secure Channel</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-12 grid lg:grid-cols-[1fr_1.1fr_1fr] gap-8 items-center">
        {/* Left — branding */}
        <div className="hidden lg:block space-y-6">
          <div className="text-[10px] font-mono tracking-[0.4em] text-[var(--cyan)] uppercase">// session_init</div>
          <h1 className="font-display font-black text-5xl leading-tight">
            Secure your <span className="text-glow-cyan text-[var(--cyan)]">exam</span>
            <br />
            with AI vigilance.
          </h1>
          <p className="text-sm text-muted-foreground font-mono leading-relaxed max-w-sm">
            ExamRisk continuously analyzes biometric signals, environment cues and behavioral patterns to maintain
            integrity throughout your examination.
          </p>
          <div className="space-y-2 pt-4">
            {["Face & gaze tracking", "Phone & object detection", "Tab & focus monitoring", "Encrypted evidence vault"].map((f) => (
              <div key={f} className="flex items-center gap-3 text-sm">
                <span className="w-1 h-1 rounded-full bg-[var(--neon-yellow)] glow-yellow" />
                <span className="font-mono text-muted-foreground">{f}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center — webcam */}
        <div className="space-y-4">
          <div className="relative">
            <WebcamFeed />
            {status === "scanning" && (
              <div className="absolute inset-0 pointer-events-none rounded-md border-2 border-[var(--cyan)] glow-cyan" />
            )}
            {status === "verified" && (
              <div className="absolute inset-0 pointer-events-none rounded-md border-2 border-[var(--neon-green)] glow-green" />
            )}
            {status === "mismatch" && (
              <div className="absolute inset-0 pointer-events-none rounded-md border-2 border-[var(--neon-red)] alert-critical" />
            )}
          </div>
          <div
            className="flex items-center justify-between px-4 py-3 bg-surface/60 border border-border rounded-md"
            style={{ borderColor: statusMeta.color }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: statusMeta.color, boxShadow: `0 0 12px ${statusMeta.color}` }}
              />
              <span className="font-display text-sm tracking-[0.25em]" style={{ color: statusMeta.color }}>
                {statusMeta.text}
              </span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground tracking-[0.2em]">
              MODEL v3.4 • LATENCY 42ms
            </span>
          </div>
        </div>

        {/* Right — form */}
        <div className="bg-card/70 border border-border rounded-md p-6 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--cyan)] to-transparent" />
          <div className="text-[10px] font-mono tracking-[0.3em] text-[var(--cyan)] uppercase mb-2">
            // candidate_login
          </div>
          <h2 className="font-display text-2xl font-bold mb-6">Identity Verification</h2>

          <label className="block">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">Student ID / Email</span>
            <input
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="STU-2025-00421"
              className="mt-1.5 w-full bg-input/60 border border-border rounded-sm px-3 py-2.5 font-mono text-sm focus:outline-none focus:border-[var(--cyan)] focus:ring-1 focus:ring-[var(--cyan)] transition"
            />
          </label>

          <button
            onClick={() => setStatus("scanning")}
            disabled={!studentId || status === "scanning"}
            className="mt-4 w-full py-2.5 font-display tracking-[0.25em] text-xs font-bold border rounded-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-[var(--cyan)]/10 border-[var(--cyan)]/50 text-[var(--cyan)] hover:bg-[var(--cyan)]/20 hover:glow-cyan"
          >
            {status === "scanning" ? "VERIFYING…" : "VERIFY IDENTITY"}
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[9px] font-mono tracking-[0.3em] text-muted-foreground">PROCEED</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <button
            disabled={status !== "verified"}
            onClick={() => {
              localStorage.setItem("examrisk_candidate_id", studentId);
              const role = localStorage.getItem("examrisk_role");
              if (role === "teacher") {
                navigate({ to: "/teacher" });
              } else {
                navigate({ to: "/student" });
              }
            }}
            className="w-full py-3 font-display tracking-[0.3em] text-sm font-black rounded-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed bg-gradient-to-r from-[var(--neon-yellow)]/20 to-[var(--neon-yellow)]/5 border border-[var(--neon-yellow)]/60 text-[var(--neon-yellow)] hover:glow-yellow"
          >
            {typeof window !== "undefined" && localStorage.getItem("examrisk_role") === "teacher" && status === "verified" ? "ENTER INSTRUCTOR CONSOLE →" : "SELECT EXAM →"}
          </button>

          {status === "mismatch" && (
            <div className="mt-4 p-3 border border-[var(--neon-red)]/50 bg-[var(--neon-red)]/10 rounded-sm text-xs font-mono text-[var(--neon-red)]">
              ⚠ Verification failed. Please face the camera directly and retry.
            </div>
          )}

          <div className="mt-6 text-[10px] font-mono text-muted-foreground tracking-wider">
            By proceeding you consent to AI-based monitoring per institutional policy.{" "}
            <Link to="/dashboard" className="text-[var(--cyan)] hover:underline">
              Policy →
            </Link>
          </div>
          <div className="mt-8 pt-6 border-t border-border flex flex-col items-center gap-2">
            <span className="text-[10px] font-mono text-muted-foreground tracking-widest uppercase">First time user?</span>
            <Link to="/register" className="text-xs font-mono text-[var(--cyan)] py-2 px-6 border border-[var(--cyan)] hover:bg-[var(--cyan)]/20 rounded-sm uppercase tracking-[0.2em] transition-all">
              Create Identity Profile
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

