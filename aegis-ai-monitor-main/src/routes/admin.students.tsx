import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, History, Unlock } from "lucide-react";

export const Route = createFileRoute("/admin/students")({
  component: StudentsMonitoring,
});

function StudentsMonitoring() {
  const [attempts, setAttempts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("http://localhost:8000/api/admin/risk-logs");
        const data = await res.json();
        setAttempts(data);
      } catch (err) {
        console.error(err);
      }
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/risk-logs");
      const data = await res.json();
      setAttempts(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleReset = async (attemptId: number) => {
    if (!confirm("Unlock exam for this student? This will clear their previous attempt history.")) return;
    try {
      await fetch(`http://localhost:8000/api/admin/reset-attempt/${attemptId}`, { method: "DELETE" });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredAttempts = attempts.filter(a =>
    a.student_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.student_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Students Monitoring</h1>
          <p className="text-zinc-400">Track student exam performance and AI risk scores.</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search student..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 w-full sm:w-64"
          />
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-zinc-300">
            <thead className="text-xs uppercase bg-zinc-800/50 text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-4">Student Name</th>
                <th className="px-6 py-4">Exam Name</th>
                <th className="px-6 py-4">Attempt Date</th>
                <th className="px-6 py-4">Score</th>
                <th className="px-6 py-4">AI Risk Score</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAttempts.map((a) => (
                <tr key={a.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                  <td className="px-6 py-4 font-medium text-white flex items-center gap-3">
                    <History className="text-zinc-500 w-4 h-4" />
                    <div>
                      <div>{a.student_name}</div>
                      <div className="text-xs text-zinc-500">{a.student_id}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-zinc-300">{a.exam_title}</td>
                  <td className="px-6 py-4 text-zinc-400">{new Date(a.start_time).toLocaleString()}</td>
                  <td className="px-6 py-4 font-bold text-white">{a.total_marks || 0}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${a.ai_risk_score > 70 ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                      a.ai_risk_score > 30 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                        'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                      {a.ai_risk_score}%
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${a.status === 'completed' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                      a.status === 'terminated' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                        'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                      }`}>
                      {a.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleReset(a.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-colors text-xs font-semibold"
                    >
                      <Unlock className="w-4 h-4" /> Reset
                    </button>
                  </td>
                </tr>
              ))}
              {filteredAttempts.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-zinc-500">
                    No attempts found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
