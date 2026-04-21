import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, ScrollText } from "lucide-react";

export const Route = createFileRoute("/admin/results")({
  component: ResultsPerformance,
});

function ResultsPerformance() {
  const [attempts, setAttempts] = useState<any[]>([]);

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

  const exportToCSV = () => {
    const headers = "Student Name,Student ID,Exam Title,Attempt Date,Score,Risk Score,Status\n";
    const rows = attempts.map(a =>
      `${a.student_name},${a.student_id},"${a.exam_title}",${new Date(a.start_time).toLocaleString()},${a.total_marks},${a.ai_risk_score},${a.status}`
    ).join("\n");

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exam_results_${new Date().getTime()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Results & Performance</h1>
          <p className="text-zinc-400">View overall student performance scores and export reports.</p>
        </div>

        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium transition-colors text-sm shadow-lg shadow-emerald-900/20"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </button>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-zinc-300">
            <thead className="text-xs uppercase bg-zinc-800/50 text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-4">Student Name</th>
                <th className="px-6 py-4">Exam Name</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Marks Obtained</th>
                <th className="px-6 py-4">Risk Evaluation</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                  <td className="px-6 py-4 font-medium text-white flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                      <ScrollText className="w-4 h-4 text-zinc-400" />
                    </div>
                    {a.student_name}
                  </td>
                  <td className="px-6 py-4 text-zinc-300">{a.exam_title}</td>
                  <td className="px-6 py-4">
                    {a.status === 'completed' ? (
                      <span className="text-emerald-400 font-medium whitespace-nowrap">Completed</span>
                    ) : (
                      <span className="text-yellow-400 font-medium whitespace-nowrap">In Progress / Terminated</span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-bold text-white text-lg">{a.total_marks || 0}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${a.ai_risk_score > 70 ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                        'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      }`}>
                      Risk Score: {a.ai_risk_score}%
                    </span>
                  </td>
                </tr>
              ))}
              {attempts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">
                    No results available yet.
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
