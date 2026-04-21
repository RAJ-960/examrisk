import { createFileRoute, Outlet, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  LayoutDashboard,
  UsersRound,
  BookOpenCheck,
  GraduationCap,
  Settings,
  LogOut,
  ShieldAlert,
  BarChart,
  ClipboardList,
  FileUp
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => {
    if (typeof window !== "undefined") {
      const role = localStorage.getItem("userRole");
      if (role !== "admin") {
        throw redirect({
          to: "/admin-login",
        });
      }
    }
  },
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");
    navigate({ to: "/admin-login" });
  };

  const navItems = [
    { name: "Dashboard Overview", path: "/admin", icon: LayoutDashboard },
    { name: "User Approvals", path: "/admin/pending", icon: UsersRound },
    { name: "Teachers Monitoring", path: "/admin/teachers", icon: GraduationCap },
    { name: "Students Monitoring", path: "/admin/students", icon: UsersRound },
    { name: "Bulk Upload Approvals", path: "/admin/uploads", icon: FileUp },
    { name: "Exams Monitoring", path: "/admin/exams", icon: ClipboardList },
    { name: "Results & Performance", path: "/admin/results", icon: BarChart },
    { name: "Risk & Violations", path: "/admin/risk-logs", icon: ShieldAlert },
  ];

  return (
    <div className="flex h-screen bg-zinc-950 text-white overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 p-6 border-b border-zinc-800">
            <div className="flex bg-indigo-600 rounded-md p-2">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-sans tracking-tight">Aegis Admin</h1>
            </div>
          </div>

          <nav className="p-4 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-3 px-3 py-2.5 rounded-md text-zinc-400 font-medium transition-colors hover:text-white hover:bg-zinc-800/80 [&.active]:bg-indigo-600 [&.active]:text-white"
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </Link>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-zinc-800">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-md text-red-400 font-medium transition-colors hover:bg-red-500/10"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
        <header className="h-16 border-b border-zinc-800 bg-zinc-900/30 flex items-center px-8 justify-between">
          <h2 className="text-zinc-200 font-medium">Administrator Portal</h2>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-900 flex items-center justify-center text-indigo-200 text-sm font-bold shadow-inner">
              A
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
