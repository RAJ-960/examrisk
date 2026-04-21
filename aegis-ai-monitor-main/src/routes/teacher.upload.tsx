import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppHeader } from "@/components/AppHeader";

export const Route = createFileRoute("/teacher/upload")({
  component: BulkUpload
});

function BulkUpload() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<any[]>([]);
  const [uploadMode, setUploadMode] = useState<"existing" | "new">("new");
  const [selectedExam, setSelectedExam] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDuration, setNewDuration] = useState("60");
  const [newStartTime, setNewStartTime] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploadHist, setUploadHist] = useState<any[]>([]);
  const teacherId = typeof window !== "undefined" ? (localStorage.getItem("examrisk_candidate_id") || "Instructor") : "Instructor";

  useEffect(() => {
    fetch("http://localhost:8000/api/admin/all-exams")
      .then(res => res.json())
      .then(data => setExams(data.filter((e: any) => e.created_by === teacherId || e.created_by === "Instructor")));

    fetch(`http://localhost:8000/api/teacher/uploads/${teacherId}`)
      .then(res => res.json())
      .then(data => setUploadHist(data))
      .catch(e => console.error(e));
  }, [teacherId]);

  const handleUpload = async () => {
    if (uploadMode === "existing" && !selectedExam) return alert("Select an exam first!");
    if (uploadMode === "new" && !newTitle) return alert("Enter a title for the new exam!");
    if (!file) return alert("Select an Excel file!");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("teacher_id", teacherId);

    if (uploadMode === "existing") {
      formData.append("exam_id", selectedExam);
    } else {
      formData.append("new_exam_title", newTitle);
      formData.append("new_exam_duration", newDuration);
      if (newStartTime) formData.append("new_exam_start", newStartTime);
    }

    try {
      const res = await fetch("http://localhost:8000/api/teacher/upload-questions", {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      alert("File submitted successfully for Admin approval!");
      window.location.reload();
    } catch (err: any) {
      alert("Upload failed: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="max-w-[800px] mx-auto px-6 py-12">
        <h1 className="text-3xl font-display font-bold text-white tracking-widest uppercase mb-8">Bulk Question Upload</h1>

        <div className="bg-surface/40 border border-border p-6 rounded-lg backdrop-blur space-y-6">
          <div>
            <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Step 1: Download Template</label>
            <a href="http://localhost:8000/api/teacher/template" download="mcq_template.xlsx" className="inline-block px-4 py-2 bg-zinc-800 text-white rounded font-mono text-xs hover:bg-[var(--cyan)] hover:text-black transition-colors">
              Download mcq_template.xlsx
            </a>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-4">Step 2: Define Target Exam</label>
            <div className="flex gap-4 mb-4">
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                <input type="radio" checked={uploadMode === "new"} onChange={() => setUploadMode("new")} className="accent-[var(--cyan)]" />
                Create New Exam
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                <input type="radio" checked={uploadMode === "existing"} onChange={() => setUploadMode("existing")} className="accent-[var(--cyan)]" />
                Add to Existing Exam
              </label>
            </div>

            {uploadMode === "new" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <input type="text" placeholder="e.g. Python Advanced Exam" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white" />
                  </div>
                  <div>
                    <input type="number" placeholder="Duration (mins)" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Start Time</label>
                    <input type="datetime-local" min={new Date().toISOString().slice(0, 16)} value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white" />
                  </div>
                </div>
              </div>
            ) : (
              <select value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)} className="w-full bg-black/40 border border-border rounded-sm py-2 px-3 text-sm font-display text-white">
                <option value="">-- Choose Existing Exam --</option>
                {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Step 3: Upload Filled Excel File (.xlsx)</label>
            <input type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full text-white font-mono text-sm file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-[var(--cyan)] file:text-black hover:file:bg-white" />
          </div>

          <button onClick={handleUpload} className="w-full py-3 bg-[var(--cyan)] text-black font-bold uppercase tracking-widest rounded-sm hover:glow-cyan mt-4">
            Submit for Admin Approval
          </button>
        </div>

        <h2 className="text-xl font-display font-bold text-white tracking-widest uppercase mt-12 mb-4">Upload History</h2>
        <div className="bg-surface/40 border border-border p-4 rounded-lg">
          {uploadHist.map((h, i) => (
            <div key={i} className="flex justify-between items-center py-3 border-b border-border/50 text-sm font-mono last:border-0">
              <span className="text-white">{h.exam_title}</span>
              <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold tracking-widest ${h.status === 'approved' ? 'bg-[#4ade80]/10 text-[#4ade80] border border-[#4ade80]/30' : h.status.startsWith('error') ? 'bg-red-500/10 text-red-400 border border-red-500/30' : h.status === 'rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/30' : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/30'}`}>
                {h.status.length > 20 ? "ERROR" : h.status}
              </span>
            </div>
          ))}
          {uploadHist.length === 0 && <div className="text-muted-foreground text-xs font-mono">No uploads found.</div>}
        </div>
      </div>
    </div>
  );
}
