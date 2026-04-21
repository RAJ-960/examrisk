import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";

export const Route = createFileRoute("/teacher/results/$examId")({
    component: ExamResults,
});

type Result = {
    id: number;
    student_id: string;
    name: string;
    email: string;
    start_time: string;
    end_time: string;
    status: string;
    total_marks: number;
    ai_risk_score: number;
    recording_path: string;
}

function ExamResults() {
    const { examId } = useParams({ from: "/teacher/results/$examId" });
    const [results, setResults] = useState<Result[]>([]);

    useEffect(() => {
        fetch(`http://localhost:8000/api/teacher/exam/${examId}/results`)
            .then((res) => res.json())
            .then((data) => setResults(data))
            .catch((e) => console.error(e));
    }, [examId]);

    return (
        <div className="min-h-screen bg-background">
            <AppHeader />
            <div className="max-w-[1200px] mx-auto px-6 py-12">
                <h1 className="text-3xl font-display font-bold text-white tracking-widest uppercase mb-2">Evaluation Grid</h1>
                <p className="text-muted-foreground font-mono text-sm tracking-widest mb-10">Exam Reference: #{examId}</p>

                <div className="bg-surface/40 border border-border backdrop-blur rounded-lg overflow-hidden">
                    {results.length === 0 ? (
                        <div className="p-20 text-center">
                            <p className="text-muted-foreground font-mono text-sm tracking-widest">No candidates have completed this exam yet.</p>
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-border bg-black/40">
                                    <th className="p-4 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Candidate</th>
                                    <th className="p-4 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Status</th>
                                    <th className="p-4 text-[10px] font-mono text-muted-foreground uppercase tracking-widest text-center">Score</th>
                                    <th className="p-4 text-[10px] font-mono text-muted-foreground uppercase tracking-widest text-center">AI Risk Rating</th>
                                    <th className="p-4 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Digital Evidence</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {results.map((r) => {
                                    const isCritical = r.ai_risk_score >= 70;
                                    const isWarn = r.ai_risk_score >= 40 && r.ai_risk_score < 70;
                                    const riskColor = isCritical ? 'text-[var(--neon-red)]' : (isWarn ? 'text-[var(--neon-yellow)]' : 'text-[var(--neon-green)]');
                                    return (
                                        <tr key={r.id} className="hover:bg-surface/50 transition-colors">
                                            <td className="p-4">
                                                <div className="font-display text-sm text-white">{r.name}</div>
                                                <div className="text-[10px] font-mono text-muted-foreground">{r.student_id}</div>
                                            </td>
                                            <td className="p-4">
                                                <span className={`px-2 py-1 text-[9px] font-mono tracking-widest rounded-sm uppercase ${r.status === 'completed' ? 'bg-border text-white' : 'bg-surface text-muted-foreground'}`}>{r.status}</span>
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className="font-display text-lg text-white">{r.total_marks}</div>
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className={`font-display text-lg ${riskColor}`}>{r.ai_risk_score}%</div>
                                            </td>
                                            <td className="p-4">
                                                {r.recording_path ? (
                                                    <div className="text-[10px] font-mono text-muted-foreground truncate max-w-[200px]" title={r.recording_path}>
                                                        {r.recording_path}
                                                    </div>
                                                ) : (
                                                    <span className="text-[10px] font-mono text-muted-foreground">NO CLIP</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
