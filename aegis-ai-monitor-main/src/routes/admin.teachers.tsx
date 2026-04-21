import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

export const Route = createFileRoute("/admin/teachers")({
  component: TeachersMonitoring,
});

function TeachersMonitoring() {
  const [exams, setExams] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("http://localhost:8000/api/admin/all-exams");
        const data = await res.json();
        setExams(data);
      } catch (err) {
        console.error(err);
      }
    }
    fetchData();
  }, []);

  const filteredExams = exams.filter(e =>
    e.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Teachers & Exams</h1>
          <p className="text-zinc-400">Monitor which instructor created which exam.</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search teacher or exam..."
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
                <th className="px-6 py-4">Teacher Name</th>
                <th className="px-6 py-4">Exam Title</th>
                <th className="px-6 py-4">Duration</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Launch Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredExams.map((e) => (
                <tr key={e.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                  <td className="px-6 py-4 font-medium text-white flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                      {e.teacher_name?.charAt(0) || '?'}
                    </div>
                    {e.teacher_name || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 text-zinc-300">{e.title}</td>
                  <td className="px-6 py-4 text-zinc-400">{e.duration_minutes} mins</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${e.status === 'published' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      e.status === 'completed' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                        'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20'
                      }`}>
                      {e.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-zinc-500">{e.start_time ? new Date(e.start_time).toLocaleString() : 'N/A'}</td>
                </tr>
              ))}
              {filteredExams.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">
                    No records found matching your search.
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
