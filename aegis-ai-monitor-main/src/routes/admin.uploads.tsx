import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";

export const Route = createFileRoute("/admin/uploads")({
  component: AdminUploads
});

function AdminUploads() {
  const [uploads, setUploads] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/pending-uploads");
      setUploads(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const handleAction = async (id: number, action: "approve" | "reject") => {
    try {
      const res = await fetch(`http://localhost:8000/api/admin/${action}-upload/${id}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) alert(data.detail);
      else alert(data.message || "Action successful");
      fetchData();
    } catch (e) {
      alert("Error: " + e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Bulk Upload Approvals</h1>
        <p className="text-zinc-400">Review and approve Excel question uploads by teachers.</p>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <table className="w-full text-sm text-left text-zinc-300">
          <thead className="text-xs uppercase bg-zinc-800/50 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="px-6 py-4">Teacher</th>
              <th className="px-6 py-4">Exam</th>
              <th className="px-6 py-4">File Name</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {uploads.map(u => (
              <tr key={u.id} className="border-b border-zinc-800/50">
                <td className="px-6 py-4">{u.teacher_name}</td>
                <td className="px-6 py-4">{u.exam_title}</td>
                <td className="px-6 py-4 font-mono text-xs">{u.file_path.split(/[/\\]/).pop()}</td>
                <td className="px-6 py-4">{new Date(u.created_at).toLocaleString()}</td>
                <td className="px-6 py-4 flex justify-center gap-2">
                  <button onClick={() => handleAction(u.id, "approve")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500/10 text-emerald-400 text-xs font-semibold hover:bg-emerald-500/20"><Check className="w-4 h-4" /> Approve</button>
                  <button onClick={() => handleAction(u.id, "reject")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-500/10 text-red-500 text-xs font-semibold hover:bg-red-500/20"><X className="w-4 h-4" /> Reject</button>
                </td>
              </tr>
            ))}
            {uploads.length === 0 && <tr><td colSpan={5} className="px-6 py-8 text-center text-zinc-500">No pending uploads.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
