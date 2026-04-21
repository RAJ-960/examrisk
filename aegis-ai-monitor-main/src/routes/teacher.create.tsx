import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";

export const Route = createFileRoute("/teacher/create")({
    component: CreateExam,
});

function CreateExam() {
    const navigate = useNavigate();
    const [title, setTitle] = useState("");
    const [duration, setDuration] = useState("30");
    const [startTime, setStartTime] = useState("");

    const [questions, setQuestions] = useState([{
        text: "", opt_a: "", opt_b: "", opt_c: "", opt_d: "", answer: "A"
    }]);

    const [saving, setSaving] = useState(false);

    const handleAddQuestion = () => {
        setQuestions([...questions, { text: "", opt_a: "", opt_b: "", opt_c: "", opt_d: "", answer: "A" }]);
    };

    const handlePublish = async () => {
        if (!title) return alert("Please enter exam title");

        setSaving(true);
        try {
            // 1. Create Exam
            const res = await fetch("http://localhost:8000/api/teacher/exam/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title,
                    duration_minutes: parseInt(duration),
                    start_time: startTime,
                    created_by: localStorage.getItem("examrisk_candidate_id") || "Instructor"
                })
            });
            const examData = await res.json();
            const examId = examData.exam_id;

            // 2. Add Questions
            for (let q of questions) {
                await fetch(`http://localhost:8000/api/teacher/exam/${examId}/questions`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(q)
                });
            }

            // 3. Publish
            await fetch(`http://localhost:8000/api/teacher/exam/${examId}/publish`, {
                method: "POST"
            });

            alert("Exam created and published successfully!");
            navigate({ to: "/teacher" });

        } catch (err) {
            alert("Error publishing exam: " + err);
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-background">
            <AppHeader />
            <div className="max-w-[800px] mx-auto px-6 py-12 pb-32">
                <h1 className="text-3xl font-display font-bold text-white tracking-widest uppercase mb-8">Craft New Examination</h1>

                <div className="space-y-6">
                    <div className="bg-surface/40 border border-border p-6 rounded-lg backdrop-blur">
                        <h2 className="text-xs font-mono tracking-widest text-[var(--cyan)] uppercase mb-6">Test Configuration</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Exam Title</label>
                                <input value={title} onChange={(e) => setTitle(e.target.value)} type="text" className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white focus:outline-none focus:border-[var(--cyan)] transition-colors" placeholder="e.g. Advanced Operating Systems" />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Duration (mins)</label>
                                    <input value={duration} onChange={(e) => setDuration(e.target.value)} type="number" className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white focus:outline-none focus:border-[var(--cyan)]" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Start Time</label>
                                    <input value={startTime} onChange={(e) => setStartTime(e.target.value)} min={new Date().toISOString().slice(0, 16)} type="datetime-local" className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white focus:outline-none focus:border-[var(--cyan)]" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {questions.map((q, i) => (
                        <div key={i} className="bg-surface/40 border border-border p-6 rounded-lg backdrop-blur relative">
                            <div className="absolute top-0 right-0 px-3 py-1 bg-border text-[9px] font-mono tracking-widest text-muted-foreground rounded-bl-lg">Q.{i + 1}</div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Question Text</label>
                                    <textarea
                                        value={q.text} onChange={(e) => { const n = [...questions]; n[i].text = e.target.value; setQuestions(n); }}
                                        className="w-full h-20 bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white focus:outline-none focus:border-[var(--cyan)] transition-colors resize-none"
                                        placeholder="What is the time complexity of QuickSort?" />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    {['opt_a', 'opt_b', 'opt_c', 'opt_d'].map((optVar, optIdx) => {
                                        const labels = ['A', 'B', 'C', 'D'];
                                        const label = labels[optIdx];
                                        return (
                                            <div key={label} className="flex gap-2">
                                                <div className="w-8 h-9 shrink-0 flex items-center justify-center bg-black/40 border border-border text-[10px] font-mono text-muted-foreground">{label}</div>
                                                <input
                                                    value={q[optVar as keyof typeof q]} onChange={(e) => { const n = [...questions]; (n[i] as any)[optVar] = e.target.value; setQuestions(n); }}
                                                    type="text" className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white focus:outline-none focus:border-[var(--cyan)]" />
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="pt-2 border-t border-border flex items-center gap-4">
                                    <label className="text-[10px] font-mono text-[var(--neon-green)] uppercase tracking-widest">Correct Answer</label>
                                    <select
                                        value={q.answer} onChange={(e) => { const n = [...questions]; n[i].answer = e.target.value; setQuestions(n); }}
                                        className="bg-black/40 border border-[var(--neon-green)]/30 rounded-sm py-1 px-3 text-sm font-display text-[var(--neon-green)] focus:outline-none">
                                        <option value="opt_a">Option A</option>
                                        <option value="opt_b">Option B</option>
                                        <option value="opt_c">Option C</option>
                                        <option value="opt_d">Option D</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    ))}

                    <button onClick={handleAddQuestion} className="w-full py-4 border border-dashed border-border text-xs font-mono text-muted-foreground uppercase tracking-widest hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors rounded-lg bg-surface/20">
                        + Add Another Question
                    </button>
                </div>
            </div>

            {/* Floating Action Bar */}
            <div className="fixed bottom-0 inset-x-0 h-20 bg-background/80 border-t border-border backdrop-blur z-40 flex items-center justify-center">
                <button
                    onClick={handlePublish}
                    disabled={saving}
                    className="px-12 py-3 bg-[var(--cyan)] text-black font-display font-bold text-sm tracking-widest rounded-sm hover:glow-cyan transition-all uppercase disabled:opacity-50">
                    {saving ? 'Publishing...' : 'Deploy & Publish Exam'}
                </button>
            </div>
        </div>
    );
}
