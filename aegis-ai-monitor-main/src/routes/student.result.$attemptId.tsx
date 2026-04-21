import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";

export const Route = createFileRoute("/student/result/$attemptId")({
    component: StudentResult,
});

function StudentResult() {
    const { attemptId } = useParams({ from: "/student/result/$attemptId" });
    const [result, setResult] = useState<any>(null);

    useEffect(() => {
        fetch(`http://localhost:8000/api/student/result/${attemptId}`)
            .then(r => r.json())
            .then(data => setResult(data))
            .catch(e => console.error(e));
    }, [attemptId]);

    if (!result) return <div className="text-white p-10 text-center font-mono">CALCULATING SCORES...</div>;

    const isSuspicious = result.ai_risk_score >= 70;

    return (
        <div className="min-h-screen bg-background">
            <AppHeader />
            <div className="max-w-[800px] mx-auto px-6 py-20 mt-10">
                <div className="bg-surface/40 border border-[var(--cyan)]/30 backdrop-blur rounded-xl p-10 text-center relative overflow-hidden">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[var(--cyan)] to-transparent" />

                    <h1 className="text-4xl font-display font-bold text-white tracking-widest uppercase mb-4">Exam Completed</h1>

                    <div className="grid grid-cols-2 gap-6 my-10 text-left">
                        <div className="bg-black/40 border border-border p-6 rounded-lg">
                            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Final Score</div>
                            <div className="text-5xl font-display font-bold text-white">{result.total_marks}</div>
                        </div>
                        <div className={`bg-black/40 border p-6 rounded-lg ${isSuspicious ? 'border-[var(--neon-red)]/50' : 'border-border'}`}>
                            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">AI Trust Score</div>
                            <div className={`text-5xl font-display font-bold ${isSuspicious ? 'text-[var(--neon-red)]' : 'text-[var(--neon-green)]'}`}>
                                {100 - result.ai_risk_score}%
                            </div>
                        </div>
                    </div>

                    {isSuspicious && (
                        <div className="mb-10 text-xs font-mono text-[var(--neon-red)] border border-[var(--neon-red)] bg-[var(--neon-red)]/10 py-3 rounded-md uppercase tracking-widest">
                            Warning: Suspicious behavior detected. Results are subject to manual review.
                        </div>
                    )}

                    <Link to="/student" className="px-10 py-3 bg-surface/50 border border-border text-white font-display font-bold text-sm tracking-widest rounded-sm hover:border-white transition-all uppercase inline-block">
                        Return to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
}
