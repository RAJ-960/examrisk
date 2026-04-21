import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";

export const Route = createFileRoute("/teacher/")({
  component: TeacherDashboard,
});

type Exam = {
  id: number;
  title: string;
  duration_minutes: number;
  start_time: string;
  end_time: string;
  status: string;
  created_by: string;
}

function TeacherDashboard() {
  const [exams, setExams] = useState<Exam[]>([]);
  const teacherId = typeof window !== "undefined" ? (localStorage.getItem("examrisk_candidate_id") || "Instructor") : "Instructor";

  useEffect(() => {
    // We fetch all exams (both draft and published) for the teacher
    fetch("http://localhost:8000/api/admin/all-exams")
      .then((res) => res.json())
      .then((data) => setExams(data.filter((e: any) => e.created_by === teacherId || e.created_by === "Instructor")))
      .catch(e => console.error(e));
  }, [teacherId]);

  return (
    <div className="min-h-screen bg-background relative">
      <AppHeader />
      <main className="max-w-[1200px] mx-auto px-6 py-12">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-3xl font-display font-bold text-white tracking-widest uppercase">Instructor Portal</h1>
            <p className="text-muted-foreground font-mono text-sm mt-2 tracking-widest">Manage MCQs and review AI Proctored sessions</p>
          </div>
          <div className="flex gap-4">
            <Link to="/teacher/upload" className="px-6 py-3 border border-[var(--cyan)] text-[var(--cyan)] font-display font-bold text-sm tracking-widest rounded-sm hover:bg-[var(--cyan)] hover:text-black transition-all uppercase inline-block">
              Excel Bulk Upload
            </Link>
            <Link to="/teacher/create" className="px-6 py-3 bg-[var(--cyan)] text-black font-display font-bold text-sm tracking-widest rounded-sm hover:glow-cyan transition-all uppercase inline-block">
              + Create New Exam
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {exams.length === 0 && (
            <div className="col-span-full py-20 text-center border border-dashed border-border rounded-lg bg-surface/20">
              <p className="text-muted-foreground font-mono text-sm tracking-widest">No active exams found in the system database.</p>
            </div>
          )}

          {exams.map(exam => (
            <div key={exam.id} className="border border-border bg-surface/40 backdrop-blur rounded-lg p-6 hover:border-[var(--cyan)]/50 transition-colors cursor-default relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-16 h-16 bg-[var(--cyan)]/10 blur-[30px] rounded-full group-hover:bg-[var(--cyan)]/30 transition-all" />

              <div className="flex justify-between items-start mb-4">
                <div className={`px-2 py-1 text-[10px] font-mono tracking-widest rounded-sm uppercase ${exam.status === 'published' ? 'bg-[var(--neon-green)]/10 text-[var(--neon-green)] border border-[var(--neon-green)]/30' : 'bg-surface border border-border text-muted-foreground'}`}>{exam.status}</div>
                <div className="text-[10px] font-mono text-muted-foreground tracking-widest">ID: {String(exam.id).padStart(4, '0')}</div>
              </div>

              <h2 className="text-xl font-display text-white mb-2">{exam.title}</h2>

              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-xs font-mono text-muted-foreground">
                  <span>Duration:</span>
                  <span className="text-white">{exam.duration_minutes}m</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-auto">
                {/* Notice the route to results screen */}
                <Link to="/teacher/results/$examId" params={{ examId: String(exam.id) }} className="w-full text-center py-2 text-[10px] font-mono tracking-widest border border-border hover:border-white transition-colors uppercase bg-black/40 rounded-sm hover:text-white">
                  View Results
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
