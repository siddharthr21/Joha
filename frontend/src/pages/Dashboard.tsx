import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from "recharts";
import { 
  Trophy, Flame, CheckCircle, FileText, ArrowRight, Award, Clock, HelpCircle, Loader 
} from "lucide-react";

interface InterviewLog {
  id: string;
  title: string;
  job_role: string;
  interview_type: string;
  difficulty: string;
  mode: string;
  overall_score: number;
  created_at: string;
}

interface DashboardData {
  interviews_completed: number;
  average_score: number;
  streak_count: number;
  total_resumes: number;
  recent_interviews: InterviewLog[];
  weekly_progress: { day: string; score: number }[];
  performance_trend: { name: string; score: number }[];
}

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get("/analytics/dashboard");
        setData(res.data);
      } catch (err: any) {
        console.error(err);
        setError("Could not retrieve dashboard statistics. Ensure backend connections are active.");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
          <Loader className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm text-slate-400">Loading your profile indicators...</p>
        </div>
      </Layout>
    );
  }

  if (error || !data) {
    return (
      <Layout>
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 p-6 rounded-2xl">
          {error || "An unexpected error occurred."}
        </div>
      </Layout>
    );
  }

  const statCards = [
    { title: "Streak Counter", value: `${data.streak_count} Days`, icon: Flame, color: "text-orange-400 bg-orange-500/5 border-orange-500/10" },
    { title: "Simulation Score", value: `${data.average_score}%`, icon: Trophy, color: "text-indigo-400 bg-indigo-500/5 border-indigo-500/10" },
    { title: "Simulations Run", value: data.interviews_completed, icon: CheckCircle, color: "text-emerald-400 bg-emerald-500/5 border-emerald-500/10" },
    { title: "Resumes Cataloged", value: data.total_resumes, icon: FileText, color: "text-purple-400 bg-purple-500/5 border-purple-500/10" }
  ];

  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Performance Cockpit</h1>
            <p className="text-slate-400 text-sm font-light mt-1">Track metrics, check weakness indexes, and schedule new interview routines.</p>
          </div>
          <Link 
            to="/interview" 
            className="inline-flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-lg shadow-indigo-600/20 transition-all active:scale-[0.98]"
          >
            <span>Launch Simulation</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Link>
        </div>

        {/* Stats Matrix */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className={`glass-panel p-5 sm:p-6 rounded-2xl border ${card.color}`}>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-slate-400 tracking-wide uppercase">{card.title}</span>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-slate-100">{card.value}</p>
              </div>
            );
          })}
        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Progress */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5">
            <h3 className="text-base font-bold text-slate-200 mb-6 flex items-center">
              <Clock className="w-4 h-4 mr-2 text-indigo-400" />
              <span>Weekly Benchmark History</span>
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.weekly_progress}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "#f8fafc" }} 
                    labelStyle={{ fontWeight: 'bold', color: '#818cf8' }}
                  />
                  <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#scoreGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Performance Trends */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5">
            <h3 className="text-base font-bold text-slate-200 mb-6 flex items-center">
              <Award className="w-4 h-4 mr-2 text-pink-400" />
              <span>Skill Category Performance</span>
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.performance_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "#f8fafc" }}
                  />
                  <Bar dataKey="score" fill="#ec4899" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Interviews */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-base font-bold text-slate-200 flex items-center">
              <HelpCircle className="w-4 h-4 mr-2 text-purple-400" />
              <span>Recent Simulation History</span>
            </h3>
            <Link to="/interview" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center transition-colors">
              <span>View All</span>
              <ArrowRight className="w-3 h-3 ml-1" />
            </Link>
          </div>

          {data.recent_interviews.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-slate-400 text-sm font-light">No simulations run yet. Start your first mock session!</p>
              <Link to="/interview" className="inline-block mt-4 text-xs font-semibold text-indigo-400 hover:underline">
                Create Interview Config
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <th className="pb-3.5 pl-2">Session Title</th>
                    <th className="pb-3.5">Difficulty</th>
                    <th className="pb-3.5">Mode</th>
                    <th className="pb-3.5">Rating Score</th>
                    <th className="pb-3.5 pr-2">Date Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {data.recent_interviews.map((log) => (
                    <tr key={log.id} className="hover:bg-white/5 transition-colors cursor-pointer group" onClick={() => navigate(log.mode === "coding" ? `/coding` : `/interview`)}>
                      <td className="py-4 pl-2 font-medium text-slate-200 group-hover:text-indigo-400 transition-colors">
                        {log.title}
                      </td>
                      <td className="py-4">
                        <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 border border-white/5 uppercase">
                          {log.difficulty}
                        </span>
                      </td>
                      <td className="py-4">
                        <span className="capitalize text-slate-400">{log.mode}</span>
                      </td>
                      <td className="py-4 font-bold text-slate-200">
                        {log.overall_score > 0 ? (
                          <span className={`${log.overall_score >= 80 ? "text-emerald-400" : log.overall_score >= 60 ? "text-amber-400" : "text-red-400"}`}>
                            {log.overall_score}%
                          </span>
                        ) : (
                          <span className="text-slate-500 font-light italic">In Progress</span>
                        )}
                      </td>
                      <td className="py-4 text-xs text-slate-400">
                        {new Date(log.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};
