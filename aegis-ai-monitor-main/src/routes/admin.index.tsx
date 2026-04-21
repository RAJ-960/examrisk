import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Users, GraduationCap, ClipboardList, AlertCircle, Clock } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  component: DashboardOverview,
});

function DashboardOverview() {
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    exams: 0,
    pending: 0,
    violations: 0
  });

  useEffect(() => {
    async function fetchData() {
      try {
        const [studentsRes, teachersRes, examsRes, pendingRes, violationsRes] = await Promise.all([
          fetch("http://localhost:8000/api/admin/all-students"),
          fetch("http://localhost:8000/api/admin/all-teachers"),
          fetch("http://localhost:8000/api/admin/all-exams"),
          fetch("http://localhost:8000/api/admin/pending-users"),
          fetch("http://localhost:8000/api/admin/risk-logs"),
        ]);

        const students = await studentsRes.json();
        const teachers = await teachersRes.json();
        const exams = await examsRes.json();
        const pending = await pendingRes.json();
        const violations = await violationsRes.json();

        setStats({
          students: students.length,
          teachers: teachers.length,
          exams: exams.length,
          pending: pending.length,
          violations: violations.filter((v: any) => v.status === "SUSPICIOUS").length || violations.length
        });

      } catch (err) {
        console.error("Dashboard fetch error:", err);
      }
    }
    fetchData();
  }, []);

  const statCards = [
    { title: "Total Students", value: stats.students, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Total Teachers", value: stats.teachers, icon: GraduationCap, color: "text-green-500", bg: "bg-green-500/10" },
    { title: "Total Exams", value: stats.exams, icon: ClipboardList, color: "text-purple-500", bg: "bg-purple-500/10" },
    { title: "Pending Registrations", value: stats.pending, icon: Clock, color: "text-yellow-500", bg: "bg-yellow-500/10" },
    { title: "Risk Violations", value: stats.violations, icon: AlertCircle, color: "text-red-500", bg: "bg-red-500/10" }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Dashboard Overview</h1>
        <p className="text-zinc-400">Welcome to the Aegis Exam Analytics Platform.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat, index) => (
          <div key={index} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-400">{stat.title}</p>
                <h3 className="text-2xl font-bold text-white mt-1">{stat.value}</h3>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 flex flex-col items-center justify-center min-h-[300px]">
          <BarChartIcon className="w-16 h-16 text-zinc-700 mb-4" />
          <h3 className="text-lg font-medium text-zinc-300">Exam Attempts Chart</h3>
          <p className="text-sm text-zinc-500">Visualization of recent exams</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 flex flex-col items-center justify-center min-h-[300px]">
          <BarChartIcon className="w-16 h-16 text-zinc-700 mb-4" />
          <h3 className="text-lg font-medium text-zinc-300">Risk Distribution</h3>
          <p className="text-sm text-zinc-500">Violations categorized by severity</p>
        </div>
      </div>
    </div>
  );
}

function BarChartIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" x2="12" y1="20" y2="10" />
      <line x1="18" x2="18" y1="20" y2="4" />
      <line x1="6" x2="6" y1="20" y2="16" />
    </svg>
  )
}
