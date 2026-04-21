import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { WebcamFeed } from "@/components/WebcamFeed";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [{ title: "Register — ExamRisk" }],
  }),
  component: RegisterPage,
});

type Status = "idle" | "registering" | "success" | "error";

function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [role, setRole] = useState("student");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleRegister = async () => {
    if (!name || !email || !studentId) {
      setErrorMsg("Please fill all fields.");
      setStatus("error");
      return;
    }

    setStatus("registering");

    // Capture Frame
    const video = document.querySelector("video");
    if (!video) {
      setErrorMsg("Camera not available. Please allow permissions.");
      setStatus("error");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const b64 = canvas.toDataURL("image/jpeg", 0.5);

    try {
      const res = await fetch("http://localhost:8000/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, student_id: studentId, role, image_base64: b64 })
      });

      const data = await res.json();
      if (res.ok) {
        setStatus("success");
      } else {
        setErrorMsg(data.detail || "Registration failed.");
        setStatus("error");
      }
    } catch (err) {
      setErrorMsg("Server unreachable.");
      setStatus("error");
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <header className="px-6 py-5 border-b border-border bg-background/60 backdrop-blur">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <Logo />
          <Link to="/" className="text-xs font-mono text-[var(--cyan)] border border-[var(--cyan)] px-4 py-2 hover:bg-[var(--cyan)]/10 rounded-sm uppercase tracking-widest transition-colors">
            ← Back to Login
          </Link>
        </div>
      </header>

      <div className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-12 grid lg:grid-cols-[1fr_1fr] gap-12 items-center">
        {/* Left — webcam */}
        <div className="space-y-4">
          <div className="text-[10px] font-mono tracking-[0.4em] text-[var(--cyan)] uppercase">
                // biometrics_capture
          </div>
          <h2 className="font-display font-bold text-3xl mb-4">Facial Recognition Setup</h2>
          <p className="text-sm font-mono text-muted-foreground mb-8">
            Please look directly at the camera in a well-lit area. Your biometric data will be securely registered to verify your identity during examinations.
          </p>
          <div className="relative">
            <WebcamFeed />
            {status === "registering" && (
              <div className="absolute inset-0 pointer-events-none rounded-md border-2 border-[var(--cyan)] glow-cyan" />
            )}
            {status === "success" && (
              <div className="absolute inset-0 pointer-events-none rounded-md border-2 border-[var(--neon-green)] glow-green" />
            )}
            {status === "error" && (
              <div className="absolute inset-0 pointer-events-none rounded-md border-2 border-[var(--neon-red)] alert-critical" />
            )}
          </div>
        </div>

        {/* Right — form */}
        <div className="bg-card/70 border border-border rounded-md p-8 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--cyan)] to-transparent" />
          <div className="text-[10px] font-mono tracking-[0.3em] text-[var(--cyan)] uppercase mb-2">
            // user_registration
          </div>
          <h2 className="font-display text-2xl font-bold mb-8">System Onboarding</h2>

          <div className="space-y-4 mb-8">
            <label className="block">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">Full Name</span>
              <input
                value={name} onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full bg-input/60 border border-border rounded-sm px-3 py-2.5 font-mono text-sm focus:outline-none focus:border-[var(--cyan)] focus:ring-1 focus:ring-[var(--cyan)] transition"
                placeholder="Alex Morgan"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">Email Address</span>
              <input
                value={email} onChange={(e) => setEmail(e.target.value)} type="email"
                className="mt-1.5 w-full bg-input/60 border border-border rounded-sm px-3 py-2.5 font-mono text-sm focus:outline-none focus:border-[var(--cyan)] focus:ring-1 focus:ring-[var(--cyan)] transition"
                placeholder="alex.morgan@university.edu"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">Unique ID Number</span>
              <input
                value={studentId} onChange={(e) => setStudentId(e.target.value)}
                className="mt-1.5 w-full bg-input/60 border border-border rounded-sm px-3 py-2.5 font-mono text-sm focus:outline-none focus:border-[var(--cyan)] focus:ring-1 focus:ring-[var(--cyan)] transition"
                placeholder="STU-2025-00421"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--cyan)]">System Role</span>
              <select
                value={role} onChange={(e) => setRole(e.target.value)}
                className="mt-1.5 w-full bg-input/60 border border-[var(--cyan)]/30 text-[var(--cyan)] rounded-sm px-3 py-2.5 font-mono text-sm focus:outline-none focus:border-[var(--cyan)] transition"
              >
                <option value="student">Student / Candidate</option>
                <option value="teacher">Instructor / Admin</option>
              </select>
            </label>
          </div>

          <button
            onClick={handleRegister}
            disabled={status === "registering" || status === "success"}
            className="w-full py-3 font-display tracking-[0.25em] text-xs font-bold border rounded-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-[var(--cyan)]/10 border-[var(--cyan)]/50 text-[var(--cyan)] hover:bg-[var(--cyan)]/20 hover:glow-cyan uppercase"
          >
            {status === "registering" ? "ENCODING BIOMETRICS…" : status === "success" ? "REGISTERED SUCCESSFULLY" : "CAPTURE FACE & REGISTER"}
          </button>

          {status === "error" && (
            <div className="mt-4 p-3 border border-[var(--neon-red)]/50 bg-[var(--neon-red)]/10 rounded-sm text-xs font-mono text-[var(--neon-red)] text-center">
              ⚠ {errorMsg}
            </div>
          )}

          {status === "success" && (
            <div className="mt-6 text-center">
              <Link to="/" className="text-sm font-mono text-[var(--neon-green)] underline">Proceed to Login →</Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
