import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, MapPin, EyeOff, Smartphone, Mic } from "lucide-react";

export const Route = createFileRoute("/admin/risk-logs")({
  component: RiskLogs,
});

function RiskLogs() {
  const [attempts, setAttempts] = useState<any[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("http://localhost:8000/api/admin/risk-logs");
        const data = await res.json();

        // Filter out low risk for the violation logs
        const highRisk = data.filter((a: any) => a.ai_risk_score > 30);
        setAttempts(highRisk);
      } catch (err) {
        console.error(err);
      }
    }
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white mb-1 leading-tight flex items-center gap-2">
          <AlertTriangle className="text-red-500 w-7 h-7" /> Risk & Violations Log
        </h1>
        <p className="text-zinc-400">Review AI-detected infractions and high-risk sessions.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {attempts.map((a) => (
          <div key={a.id} className="rounded-xl border border-red-900/50 bg-[#160c0f] overflow-hidden">
            <div className="p-4 border-b border-red-900/30 bg-red-950/20 flex flex-col sm:flex-row justify-between items-start sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-red-200">{a.student_name} — High Risk Flagged</h3>
                <p className="text-sm text-red-400/80">Exam: {a.exam_title}</p>
              </div>
              <div className="mt-2 sm:mt-0 flex items-center gap-3">
                <div className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm font-bold border border-red-500/30">
                  Risk Score: {a.ai_risk_score}%
                </div>
                <div className="text-sm text-zinc-500">
                  {new Date(a.start_time).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Mock Violations corresponding to high risk score */}
              <ViolationCard
                title="Tab Switching"
                detected={a.ai_risk_score > 60}
                icon={EyeOff}
                description="Window focus lost multiple times"
              />
              <ViolationCard
                title="Mobile Phone"
                detected={a.ai_risk_score > 80}
                icon={Smartphone}
                description="Foreign object detected in frame"
              />
              <ViolationCard
                title="Audio / Voices"
                detected={a.ai_risk_score > 50 && a.ai_risk_score < 70}
                icon={Mic}
                description="Background noise exceeded threshold"
              />
              <ViolationCard
                title="Multiple Faces / Missing"
                detected={a.ai_risk_score > 40 && a.ai_risk_score < 60}
                icon={MapPin}
                description="Biometric face displacement"
              />
            </div>

            <div className="px-6 py-4 bg-black/40 border-t border-red-900/30 flex justify-between items-center">
              <span className="text-zinc-400 text-sm">Evidence recordings are automatically saved to backend.</span>
              <button className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-medium rounded-lg transition-colors">
                View Incident Recording
              </button>
            </div>
          </div>
        ))}

        {attempts.length === 0 && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-12 text-center">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-zinc-500" />
            </div>
            <p className="text-lg font-medium text-white mb-2">No High Risk Logs Found</p>
            <p className="text-zinc-400">All recent exams seem to be clean of violations.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ViolationCard({ title, detected, description, icon: Icon }: any) {
  return (
    <div className={`p-4 rounded-xl border ${detected ? 'border-red-500/30 bg-red-500/5' : 'border-zinc-800 bg-zinc-900/50 opacity-50'}`}>
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${detected ? 'bg-red-500/20 text-red-400' : 'bg-zinc-800 text-zinc-500'}`}>
          <Icon className="w-5 h-5" />
        </div>
        <h4 className={`font-semibold text-sm ${detected ? 'text-red-200' : 'text-zinc-400'}`}>{title}</h4>
      </div>
      <p className={`text-xs ${detected ? 'text-red-300' : 'text-zinc-500'}`}>{detected ? description : 'No instances detected'}</p>
    </div>
  )
}
