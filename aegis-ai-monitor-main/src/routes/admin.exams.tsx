import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Calendar, Filter } from "lucide-react";

export const Route = createFileRoute("/admin/exams")({
  component: ExamsMonitoring,
});

function ExamsMonitoring() {
  const [exams, setExams] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");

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

  const filteredExams = filter === "all" ? exams : exams.filter(e => e.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Exams Inventory</h1>
          <p className="text-zinc-400">View all exams present in the system.</p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-zinc-500" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 text-white text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 outline-none"
          >
            <option value="all">All Exams</option>
            <option value="draft">Draft Exams</option>
            <option value="published">Published</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {filteredExams.map((e) => (
          <div key={e.id} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 shadow-sm hover:border-zinc-700 transition-colors">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-white leading-tight">{e.title}</h3>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${e.status === 'published' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  e.status === 'completed' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                    'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20'
                }`}>
                {e.status.toUpperCase()}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center text-sm text-zinc-400">
                <Calendar className="w-4 h-4 mr-2 text-zinc-500" />
                Created: {new Date(e.start_time).toLocaleDateString()}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-zinc-800/50 mt-4">
                <div>
                  <p className="text-xs text-zinc-500 mb-1">Duration</p>
                  <p className="text-sm font-medium text-zinc-300">{e.duration_minutes} Minutes</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 mb-1">Author</p>
                  <p className="text-sm font-medium text-zinc-300 truncate">{e.teacher_name}</p>
                </div>
              </div>
            </div>
          </div>
        ))}

        {filteredExams.length === 0 && (
          <div className="col-span-3 lg:col-span-3 text-center py-12 text-zinc-500 border border-zinc-800/50 rounded-xl border-dashed">
            No exams found for the selected filter.
          </div>
        )}
      </div>
    </div>
  );
}
