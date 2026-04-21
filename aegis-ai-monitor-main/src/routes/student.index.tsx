import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";

export const Route = createFileRoute("/student/")({
  component: StudentDashboard,
});

type Exam = {
  id: number;
  title: string;
  duration_minutes: number;
  start_time: string;
  end_time: string;
}

function StudentDashboard() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<Exam[]>([]);
  const [attemptedExamIds, setAttemptedExamIds] = useState<number[]>([]);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetch("http://localhost:8000/api/student/exams")
      .then((res) => res.json())
      .then((data) => setExams(data))
      .catch((e) => console.error(e));

    const sId = localStorage.getItem("examrisk_candidate_id");
    if (sId) {
      fetch(`http://localhost:8000/api/student/${sId}/attempted_exams`)
        .then((res) => res.json())
        .then((data) => setAttemptedExamIds(data))
        .catch((e) => console.error(e));
    }
  }, []);

  const handleStartExam = async (exam: Exam) => {
    const studentId = localStorage.getItem("examrisk_candidate_id");
    if (!studentId) {
      alert("Unauthorized! Please login via biometrics first.");
      return;
    }
    const st = new Date(exam.start_time);
    const et = new Date(exam.end_time);
    if (now < st) {
      alert("Unauthorized: Exam has not started yet.");
      return;
    }
    if (now > et) {
      alert("Unauthorized: Exam is already over.");
      return;
    }
    try {
      const res = await fetch(`http://localhost:8000/api/student/exam/${exam.id}/start?student_id=${studentId}`, {
        method: "POST"
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.detail || "Error starting exam.");
        return;
      }

      if (data.status === "success") {
        // Store attempt ID to pass to dashboard
        localStorage.setItem("current_attempt_id", String(data.attempt_id));
        localStorage.setItem("current_exam_id", String(exam.id));
        localStorage.setItem("current_exam_duration", String(exam.duration_minutes));
        localStorage.setItem("current_exam_end_time", exam.end_time);
        navigate({ to: "/dashboard" });
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-background relative">
      <AppHeader />
      <main className="max-w-[1200px] mx-auto px-6 py-12">
        <h1 className="text-3xl font-display font-bold text-white tracking-widest uppercase mb-10">Available Assessments</h1>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {exams.length === 0 && (
            <div className="col-span-full py-20 text-center border border-dashed border-border rounded-lg bg-surface/20">
              <p className="text-muted-foreground font-mono text-sm tracking-widest">No assessments are currently available for you.</p>
            </div>
          )}

          {exams.map(exam => (
            <div key={exam.id} className="border border-[var(--cyan)]/30 bg-surface/40 backdrop-blur rounded-lg p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--cyan)]/5 blur-[50px] rounded-full group-hover:bg-[var(--cyan)]/20 transition-all pointer-events-none" />

              <h2 className="text-xl font-display text-white mb-2 relative z-10">{exam.title}</h2>
              <div className="space-y-1 mb-6 relative z-10">
                <div className="flex justify-between text-xs font-mono text-muted-foreground">
                  <span>Duration:</span>
                  <span className="text-white">{exam.duration_minutes} Minutes</span>
                </div>
              </div>

              <div className="mt-auto relative z-10 flex items-center justify-between gap-4">
                {(() => {
                  const st = new Date(exam.start_time);
                  const et = new Date(exam.end_time);
                  if (attemptedExamIds.includes(exam.id)) {
                    return <button disabled className="w-full py-3 bg-[var(--neon-red)]/10 text-[var(--neon-red)] border border-[var(--neon-red)]/30 font-display font-bold text-sm tracking-widest rounded-sm uppercase cursor-not-allowed">Exam Completed</button>
                  } else if (now < st) {
                    return <button disabled className="w-full py-3 bg-surface text-muted-foreground border border-border font-display font-bold text-sm tracking-widest rounded-sm uppercase cursor-not-allowed">Exam Not Started Yet</button>
                  } else if (now > et) {
                    return <button disabled className="w-full py-3 bg-[var(--neon-red)]/10 text-[var(--neon-red)] border border-[var(--neon-red)]/30 font-display font-bold text-sm tracking-widest rounded-sm uppercase cursor-not-allowed">Exam Time Over</button>
                  } else {
                    return (
                      <button onClick={() => handleStartExam(exam)} className="w-full py-3 bg-[var(--cyan)] text-black font-display font-bold text-sm tracking-widest rounded-sm hover:glow-cyan transition-all uppercase hover:bg-white">
                        VERIFY & START EXAM
                      </button>
                    );
                  }
                })()}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
