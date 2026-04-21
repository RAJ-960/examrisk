import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Panel } from "@/components/Panel";
import { StatusPill } from "@/components/StatusPill";
import { WebcamFeed } from "@/components/WebcamFeed";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Live Monitor — ExamRisk" },
      { name: "description", content: "Real-time AI exam proctoring dashboard with risk score and event logs." },
      { property: "og:title", content: "ExamRisk Live Monitor" },
      { property: "og:description", content: "Real-time webcam analysis, behavioral signals and risk scoring." },
    ],
  }),
  component: Dashboard,
});

type LogEvent = {
  id: number;
  time: string;
  type: string;
  level: "info" | "warn" | "critical";
};

function Dashboard() {
  // Application State
  const [risk, setRisk] = useState(0);
  const maxRiskRef = useRef(0);
  const [logs, setLogs] = useState<LogEvent[]>([]);
  const getInitialSeconds = () => {
    if (typeof window === "undefined") return 60 * 45;
    const endTimeStr = localStorage.getItem("current_exam_end_time");
    if (endTimeStr && endTimeStr !== "undefined") {
      const et = new Date(endTimeStr);
      const rem = Math.floor((et.getTime() - Date.now()) / 1000);
      return Math.max(0, rem);
    }
    const storedDuration = localStorage.getItem("current_exam_duration");
    return storedDuration && storedDuration !== "undefined" ? parseInt(storedDuration) * 60 : 60 * 45;
  };
  const [seconds, setSeconds] = useState(getInitialSeconds());
  const [fullscreen, setFullscreen] = useState(false);
  const idRef = useRef(0);

  // New Live API State
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [readyForNextFrame, setReadyForNextFrame] = useState(false);
  const [annotatedImage, setAnnotatedImage] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState({
    face: "Missing", eye: "Center", head: "Forward", phone: "None", status: "NORMAL"
  });
  const [speechText, setSpeechText] = useState<string>("");
  const recognitionRef = useRef<any>(null);
  const [terminationReason, setTerminationReason] = useState<string | null>(null);
  const navigate = useNavigate();

  // MCQ State
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const attemptId = typeof window !== "undefined" ? localStorage.getItem("current_attempt_id") : null;
  const examId = typeof window !== "undefined" ? localStorage.getItem("current_exam_id") : null;
  const candidateName = typeof window !== "undefined" ? (localStorage.getItem("examrisk_candidate_name") || "CANDIDATE") : "CANDIDATE";
  const studentId = typeof window !== "undefined" ? (localStorage.getItem("examrisk_candidate_id") || "ID-UNKNOWN") : "ID-UNKNOWN";

  useEffect(() => {
    if (examId) {
      fetch(`http://localhost:8000/api/student/exam/${examId}/questions`)
        .then(r => r.json())
        .then(data => {
          const shuffled = [...data].sort(() => Math.random() - 0.5);
          setQuestions(shuffled);
        })
        .catch(e => console.error("Could not load questions", e));
    }
  }, [examId]);

  const handleFinalSubmit = async (finalRisk = risk, autoNavigate = true) => {
    const maxAchievedRisk = Math.max(finalRisk, maxRiskRef.current);
    if (!attemptId) return;
    try {
      await fetch("http://localhost:8000/api/student/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attempt_id: parseInt(attemptId), ai_risk_score: maxAchievedRisk, recording_path: "" })
      });
      if (autoNavigate) navigate({ to: `/student/result/${attemptId}` });
    } catch (e) {
      console.error(e);
    }
  };

  const handleOptionSelect = async (questionId: number, optionKey: string) => {
    if (terminationReason) return;
    setAnswers({ ...answers, [questionId]: optionKey });
    if (attemptId) {
      await fetch("http://localhost:8000/api/student/exam/submit_answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attempt_id: parseInt(attemptId),
          question_id: questionId,
          selected_option: optionKey
        })
      }).catch(console.error);
    }
  };

  // 1. Establish Backend Connection
  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8000/ws/exam/1");
    setWs(socket);

    socket.onopen = () => {
      console.log("LIVE API LINK CONNECTED");
      setReadyForNextFrame(true);
    };

    socket.onmessage = (event) => {
      if (terminationReason) return;
      const d = JSON.parse(event.data);

      setRisk(d.score);
      if (d.score > maxRiskRef.current) {
        maxRiskRef.current = d.score;
      }
      if (d.annotated_image) {
        setAnnotatedImage(d.annotated_image);
      }

      setTelemetry({
        face: d.multi_face ? "Multiple Detected!" : d.face_detected ? "Detected" : "Missing",
        eye: d.eye_dir,
        head: d.head_mov,
        phone: d.mobile ? "Detected!" : "None",
        status: d.status
      });

      if (d.mobile && !terminationReason) {
        setTerminationReason("PROHIBITED DEVICE (MOBILE PHONE) DETECTED");
        setRisk(100);
        maxRiskRef.current = 100;
        handleFinalSubmit(100, false);
        socket.close();
        return;
      }

      if (d.warnings?.includes("AUDIO TERMINATE") && !terminationReason) {
        setTerminationReason("AUDIO CHEATING (SPOKEN ANSWERS DETECTED)");
        setRisk(100);
        maxRiskRef.current = 100;
        handleFinalSubmit(100, false);
        socket.close();
        return;
      }

      // Synchronize Logs with AI Warnings
      if (d.warnings && d.warnings.length > 0) {
        setLogs(prev => {
          const lastLog = prev[0];
          // Prevent spamming the exact same warning every millisecond
          if (lastLog?.type !== d.warnings[0]) {
            idRef.current += 1;
            return [{
              id: idRef.current,
              time: new Date().toLocaleTimeString("en-GB"),
              type: d.warnings[0],
              level: d.status === "SUSPICIOUS" ? "critical" : "warn"
            }, ...prev].slice(0, 40);
          }
          return prev;
        });
      }

      // Unlock camera to take the next frame
      setReadyForNextFrame(true);
    };

    socket.onclose = () => console.log("API CONNECTION SEVERED");

    return () => socket.close();
  }, [terminationReason]);

  // Speech Recognition API setup
  useEffect(() => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition && !terminationReason) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true; // Instantly grab text without waiting for pauses
      recognition.lang = 'en-IN'; // Better accuracy for Indian accents

      recognition.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          finalTranscript += event.results[i][0].transcript;
        }
        if (finalTranscript.trim()) {
          setSpeechText(finalTranscript.trim());
        }
      };

      recognition.onerror = (e: any) => {
        setSpeechText(`ERR: ${e.error}`);
        console.error('Speech rec error', e.error);
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          recognitionRef.current = null; // Prevent restart
        }
      };

      recognition.onend = () => {
        if (!terminationReason && recognitionRef.current) {
          setTimeout(() => {
            try { recognitionRef.current?.start(); } catch (e) { }
          }, 1000);
        }
      };

      try {
        recognition.start();
        recognitionRef.current = recognition;
      } catch (e) { }
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, [terminationReason]);

  // 2. Anti-Cheat Visibility API (Tab Switch/Minimize Detection)
  useEffect(() => {
    const onVisChange = () => {
      if (document.hidden && !terminationReason) {
        console.warn("TAB SWITCH DETECTED");
        setTerminationReason("ALT+TAB / WINDOW FOCUS LOST");
        setRisk(100);
        maxRiskRef.current = 100;
        if (ws) ws.close();
        handleFinalSubmit(100, false);
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, [ws, terminationReason]);

  // Function to dispatch frames
  const handleFrameCapture = (base64Data: string) => {
    if (ws && ws.readyState === WebSocket.OPEN && !terminationReason && readyForNextFrame) {
      setReadyForNextFrame(false);

      const payload: any = { image: base64Data };
      if (speechText && !speechText.startsWith("ERR:")) {
        payload.spoken_text = speechText;
        if (questions[currentQIndex]) {
          payload.current_options = [
            questions[currentQIndex].opt_a,
            questions[currentQIndex].opt_b,
            questions[currentQIndex].opt_c,
            questions[currentQIndex].opt_d,
          ];
        }
        setSpeechText("");
      }
      ws.send(JSON.stringify(payload));
    }
  };

  // Timer
  useEffect(() => {
    if (terminationReason) return;
    const i = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          clearInterval(i);
          handleFinalSubmit(risk);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(i);
  }, [terminationReason, risk]);

  // Fullscreen detection
  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const time = useMemo(() => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [seconds]);

  const level = terminationReason ? "critical" : risk < 40 ? "normal" : risk < 70 ? "warn" : "critical";
  const borderColor =
    level === "normal" ? "transparent" : level === "warn" ? "var(--neon-yellow)" : "var(--neon-red)";

  const requestFs = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  return (
    <div className="min-h-screen relative">
      {/* Global alert border */}
      <div
        className={`pointer-events-none fixed inset-0 z-40 border-[3px] rounded-sm transition-all duration-300 ${level === "critical" ? "alert-critical" : ""
          }`}
        style={{ borderColor }}
      />

      <AppHeader />

      {/* Top status bar */}
      <div className="border-b border-border bg-surface/40 backdrop-blur">
        <div className="max-w-[1600px] mx-auto px-6 py-3 flex flex-wrap items-center gap-4 justify-between">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-muted-foreground">Candidate</div>
              <div className="font-display text-sm tracking-wider">{candidateName.toUpperCase()} · {studentId}</div>
            </div>
            <div className="hidden sm:block w-px h-8 bg-border" />
            <div>
              <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-muted-foreground">Exam</div>
              <div className="font-display text-sm tracking-wider">CS-401 · ALGORITHMS · FINAL</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={requestFs}
              className={`px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.25em] border rounded-sm transition ${fullscreen
                ? "border-[var(--neon-green)] text-[var(--neon-green)] glow-green"
                : "border-[var(--neon-yellow)]/50 text-[var(--neon-yellow)] hover:glow-yellow"
                }`}
            >
              {fullscreen ? "■ Fullscreen Locked" : "⛶ Enter Fullscreen"}
            </button>
            <div className={`px-4 py-2 border rounded-sm ${terminationReason ? 'bg-red-900/40 border-red-500' : 'bg-black/40 border-[var(--cyan)]/40'}`}>
              <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-muted-foreground">Status</div>
              <div className={`font-display font-bold text-2xl tracking-wider ${terminationReason ? 'text-red-500 text-glow-red' : 'text-[var(--cyan)] text-glow-cyan'}`}>{terminationReason ? 'TERMINATED' : 'ACTIVE'}</div>
            </div>
          </div>
        </div>
      </div>

      {terminationReason ? (
        <div className="max-w-[1200px] mx-auto mt-20 p-20 bg-red-950 border border-red-500 flex flex-col items-center justify-center text-center rounded-lg shadow-[0_0_100px_rgba(239,68,68,0.8)] relative z-10">
          <h1 className="text-6xl text-white font-black mb-6 font-display uppercase tracking-widest text-glow-red">‼️ EXAM TERMINATED ‼️</h1>
          <h2 className="text-3xl text-red-100 border-b-2 border-red-500/50 pb-6 mb-6 tracking-widest font-mono uppercase">{terminationReason}</h2>
          <h3 className="text-xl text-red-200 font-mono tracking-widest mb-10">Action: Severe Policy Violation Logged. Result is invalidated.</h3>
          <button onClick={() => navigate({ to: `/student/result/${attemptId}` })} className="px-10 py-4 border border-red-400 bg-red-900/50 text-white font-display uppercase tracking-widest hover:bg-red-600 transition-colors">
            View Official AI Report
          </button>
        </div>
      ) : (
        <main className="max-w-[1600px] mx-auto px-6 py-6 grid lg:grid-cols-[1.3fr_1fr_1fr] gap-5">
          {/* LEFT: Webcam */}
          <div className="space-y-5">
            <Panel title="Live AI Camera Engine" accent="cyan" right={<span className="text-[9px] font-mono text-[var(--cyan)]">ws://localhost:8000/ws/exam</span>}>
              <div className="p-3">
                <WebcamFeed annotatedImage={annotatedImage} onFrameCapture={handleFrameCapture} readyForNextFrame={readyForNextFrame} />
              </div>
              <div className="grid grid-cols-3 gap-px bg-border">
                {[
                  { label: "Status", value: telemetry.status },
                  { label: "Server", value: "Python Core" },
                  { label: "Link", value: "WebSocket" },
                ].map((m) => (
                  <div key={m.label} className="bg-card px-3 py-2">
                    <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-muted-foreground">{m.label}</div>
                    <div className="font-display text-sm text-[var(--cyan)]">{m.value}</div>
                  </div>
                ))}
              </div>
              {/* Audio Debug HUD */}
              <div className="p-2 border-t border-border bg-black/40 flex items-center justify-between text-[10px] font-mono">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[var(--neon-green)] animate-pulse" />
                  <span className="text-[var(--neon-green)]">MIC ACTIVE</span>
                </div>
                <span className="text-muted-foreground truncate ml-4 max-w-[200px]">Last detected: "{speechText || '...'}"</span>
              </div>
            </Panel>

            <Panel title="Realtime Analysis" accent="green">
              <div className="grid grid-cols-2 gap-3 p-4">
                <StatusPill icon={<FaceIcon />} label="Face Target" value={telemetry.face} status={telemetry.face === "Multiple Detected!" ? "bad" : telemetry.face === "Missing" ? "warn" : "ok"} />
                <StatusPill icon={<EyeIcon />} label="Gaze Vector" value={telemetry.eye} status={telemetry.eye.includes("Extreme") ? "bad" : "ok"} />
                <StatusPill icon={<HeadIcon />} label="Head Pitch" value={telemetry.head} status={telemetry.head === "High" ? "bad" : "ok"} />
                <StatusPill icon={<PhoneIcon />} label="Hardware" value={telemetry.phone} status={telemetry.phone === "Detected!" ? "bad" : "ok"} />
              </div>
            </Panel>
          </div>

          {/* CENTER: MCQ Interface */}
          <div className="space-y-5">
            <Panel title={`Question ${currentQIndex + 1} of ${Math.max(questions.length, 1)}`} accent="cyan" right={<span className="text-[var(--neon-green)] font-display tracking-widest">{time}</span>}>
              {questions.length > 0 ? (
                <div className="p-6">
                  <div className="text-white font-display text-2xl mb-12 leading-relaxed">
                    {questions[currentQIndex].question_text}
                  </div>

                  <div className="space-y-4">
                    {['opt_a', 'opt_b', 'opt_c', 'opt_d'].map((key) => {
                      const labels = { opt_a: 'A', opt_b: 'B', opt_c: 'C', opt_d: 'D' };
                      return (
                        <label key={key} className={`flex items-center gap-4 p-4 border rounded-md cursor-pointer transition-colors ${answers[questions[currentQIndex].id] === key ? 'border-[var(--cyan)] bg-[var(--cyan)]/10 shadow-[0_0_15px_rgba(0,255,255,0.1)]' : 'border-border bg-surface/30 hover:bg-surface'}`}>
                          <input type="radio" name={`q_${questions[currentQIndex].id}`} checked={answers[questions[currentQIndex].id] === key} onChange={() => handleOptionSelect(questions[currentQIndex].id, key)} className="hidden" />

                          <div className={`w-8 h-8 rounded-sm border flex items-center justify-center shrink-0 text-[10px] font-mono transition-colors ${answers[questions[currentQIndex].id] === key ? 'border-[var(--cyan)] text-[var(--cyan)] bg-[var(--cyan)]/20' : 'border-muted-foreground text-muted-foreground'}`}>
                            {(labels as any)[key]}
                          </div>

                          <div className="font-display text-base text-white/90">{questions[currentQIndex][key]}</div>
                        </label>
                      )
                    })}
                  </div>

                  <div className="flex justify-between items-center mt-12 pt-6 border-t border-border">
                    <button onClick={() => setCurrentQIndex(Math.max(0, currentQIndex - 1))} disabled={currentQIndex === 0} className="px-6 py-3 border border-border text-xs font-mono uppercase tracking-widest text-muted-foreground hover:text-white hover:border-white disabled:opacity-20 transition-all rounded-sm">Previous</button>

                    {currentQIndex === questions.length - 1 ? (
                      <button onClick={() => handleFinalSubmit(risk)} className="px-8 py-3 bg-[var(--cyan)] text-black font-display font-bold text-sm tracking-widest uppercase rounded-sm hover:glow-cyan shadow-[0_0_20px_rgba(0,255,255,0.3)] transition-all">Submit Exam</button>
                    ) : (
                      <button onClick={() => setCurrentQIndex(Math.min(questions.length - 1, currentQIndex + 1))} className="px-8 py-3 bg-surface text-white font-display text-sm tracking-widest uppercase border border-border hover:border-white transition-all rounded-sm">Next Question</button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-20 text-center text-[10px] font-mono tracking-widest text-muted-foreground uppercase">
                  Loading Examination Data...
                </div>
              )}
            </Panel>
          </div>

          {/* RIGHT: Activity Log */}
          <div className="space-y-5 flex flex-col h-full">
            <Panel title="Risk Assessment" accent="cyan">
              <div className="p-6 flex flex-col items-center">
                <div className="relative flex items-center justify-center mb-6">
                  <svg className="w-40 h-40 transform -rotate-90">
                    <circle cx="80" cy="80" r="70" className="stroke-surface/80" strokeWidth="8" fill="none" />
                    <circle cx="80" cy="80" r="70" className="transition-all duration-1000 ease-out" strokeWidth="8" fill="none" strokeDasharray="440" strokeDashoffset={440 - (440 * risk) / 100} style={{ stroke: level === 'normal' ? 'var(--neon-green)' : level === 'warn' ? 'var(--neon-yellow)' : 'var(--neon-red)' }} strokeLinecap="round" />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.2em] mb-1">Risk Score</div>
                    <div className={`text-4xl font-display font-bold ${level === 'normal' ? 'text-[var(--neon-green)]' : level === 'warn' ? 'text-[var(--neon-yellow)]' : 'text-[var(--neon-red)]'}`}>
                      {risk}
                    </div>
                  </div>
                </div>

                <div className="w-full flex justify-between gap-2 text-center text-[9px] font-mono tracking-widest uppercase">
                  <div className={`flex-1 py-1.5 px-1 border rounded-sm ${level === 'normal' ? 'border-[var(--neon-green)] text-[var(--neon-green)] bg-[var(--neon-green)]/10' : 'border-border text-muted-foreground bg-surface/30'}`}>Normal</div>
                  <div className={`flex-1 py-1.5 px-1 border rounded-sm ${level === 'warn' ? 'border-[var(--neon-yellow)] text-[var(--neon-yellow)] bg-[var(--neon-yellow)]/10' : 'border-border text-muted-foreground bg-surface/30'}`}>Warning</div>
                  <div className={`flex-1 py-1.5 px-1 border rounded-sm ${level === 'critical' ? 'border-[var(--neon-red)] text-[var(--neon-red)] bg-[var(--neon-red)]/10' : 'border-border text-muted-foreground bg-surface/30'}`}>Critical</div>
                </div>
              </div>
            </Panel>

            <Panel
              title="AI Proctor Log"
              accent="yellow"
              right={
                <span className="text-[9px] font-mono text-muted-foreground tracking-[0.2em]">
                  {logs.length} violations
                </span>
              }
              className="flex-1"
            >
              <div className="max-h-[460px] overflow-y-auto divide-y divide-border">
                {logs.length === 0 && (
                  <div className="px-4 py-8 text-center text-xs font-mono text-[var(--neon-green)] glow-green tracking-widest mt-10">
                    MONITORING ACTIVE. NO VIOLATIONS.
                  </div>
                )}
                {logs.map((l) => {
                  const c =
                    l.level === "info"
                      ? "var(--neon-green)"
                      : l.level === "warn"
                        ? "var(--neon-yellow)"
                        : "var(--neon-red)";
                  return (
                    <div
                      key={l.id}
                      className="flex items-start gap-3 px-4 py-2.5 hover:bg-surface/40 transition group"
                      style={{ borderLeft: `2px solid ${c}` }}
                    >
                      <span
                        className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: c, boxShadow: `0 0 6px ${c}` }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-mono truncate" style={{ color: c }}>
                          {l.type}
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground tracking-wider">
                          {l.time} · severity:{l.level}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>
        </main>
      )}

      {(!fullscreen && !terminationReason) && (
        <div className="fixed bottom-4 right-4 z-40 max-w-sm bg-card border border-[var(--neon-yellow)]/60 rounded-md p-4 backdrop-blur shadow-2xl">
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 mt-1.5 rounded-full bg-[var(--neon-yellow)] glow-yellow flicker" />
            <div className="flex-1">
              <div className="font-display text-sm tracking-wider text-[var(--neon-yellow)]">
                FULLSCREEN REQUIRED
              </div>
              <div className="text-xs font-mono text-muted-foreground mt-1">
                Exam integrity policy requires fullscreen mode.
              </div>
              <button
                onClick={requestFs}
                className="mt-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--neon-yellow)] hover:underline"
              >
                Enable now →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FaceIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="10" r="0.8" fill="currentColor" />
      <circle cx="15" cy="10" r="0.8" fill="currentColor" />
      <path d="M9 15c1 1 2 1.5 3 1.5s2-.5 3-1.5" strokeLinecap="round" />
    </svg>
  );
}
function EyeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function HeadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2a7 7 0 0 0-7 7v3l-1 3h2v3a3 3 0 0 0 3 3h2v3" />
      <path d="M16 11h.01" />
    </svg>
  );
}
function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <path d="M11 18h2" />
    </svg>
  );
}
