import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, X, UserSearch } from "lucide-react";

export const Route = createFileRoute("/admin/pending")({
  component: PendingRequests,
});

function PendingRequests() {
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [approvedUsers, setApprovedUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"pending" | "approved">("pending");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pendingRes, approvedRes] = await Promise.all([
        fetch("http://localhost:8000/api/admin/pending-users"),
        fetch("http://localhost:8000/api/admin/approved-users")
      ]);
      setPendingUsers(await pendingRes.json());
      setApprovedUsers(await approvedRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (userId: number, action: "approve" | "reject") => {
    try {
      await fetch(`http://localhost:8000/api/admin/${action}-user/${userId}`, {
        method: "POST"
      });
      fetchData(); // Refresh list
    } catch (err) {
      console.error("Action error:", err);
    }
  };

  const displayList = activeTab === "pending" ? pendingUsers : approvedUsers;

  if (loading) return <div className="text-zinc-500">Loading user lists...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white mb-1">User Approvals</h1>
        <p className="text-zinc-400">Review registration requests and manage approved students and teachers.</p>
      </div>

      <div className="flex bg-zinc-900/80 p-1.5 rounded-lg border border-zinc-800 w-full sm:w-max">
        <button
          onClick={() => setActiveTab("pending")}
          className={`flex-1 sm:px-6 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'pending' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'}`}
        >
          Pending Requests ({pendingUsers.length})
        </button>
        <button
          onClick={() => setActiveTab("approved")}
          className={`flex-1 sm:px-6 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'approved' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'}`}
        >
          Approved Users ({approvedUsers.length})
        </button>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        {displayList.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-4">
              <UserSearch className="w-8 h-8 text-zinc-500" />
            </div>
            <h3 className="text-lg font-medium text-white mb-1">No {activeTab} users</h3>
            <p className="text-zinc-400">There are currently no users in this list.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-zinc-300">
              <thead className="text-xs uppercase bg-zinc-800/50 text-zinc-400 border-b border-zinc-800">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Registration Date</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayList.map((u) => (
                  <tr key={u.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-white">{u.name}</td>
                    <td className="px-6 py-4 text-zinc-400">{u.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${u.role === 'teacher' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        }`}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-zinc-500">{new Date(u.created_at).toLocaleString()}</td>
                    <td className="px-6 py-4">
                      {activeTab === "pending" ? (
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleAction(u.id, "approve")}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors text-xs font-semibold"
                          >
                            <Check className="w-4 h-4" /> Approve
                          </button>
                          <button
                            onClick={() => handleAction(u.id, "reject")}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors text-xs font-semibold"
                          >
                            <X className="w-4 h-4" /> Reject
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          <button
                            onClick={() => handleAction(u.id, "reject")}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors text-xs font-semibold"
                          >
                            <X className="w-4 h-4" /> Revoke Access
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
