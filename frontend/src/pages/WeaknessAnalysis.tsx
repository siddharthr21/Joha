import React, { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer 
} from "recharts";
import { Activity, AlertTriangle, CheckCircle, Loader } from "lucide-react";

interface WeaknessData {
  radar_data: { subject: string; score: number; fullMark: number }[];
  weaknesses: string[];
}

export const WeaknessAnalysis: React.FC = () => {
  const [data, setData] = useState<WeaknessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWeakness = async () => {
      try {
        const res = await api.get("/analytics/weaknesses");
        setData(res.data);
      } catch (err) {
        console.error(err);
        setError("Failed to fetch weakness diagnostics. Complete some interviews first.");
      } finally {
        setLoading(false);
      }
    };
    fetchWeakness();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
          <Loader className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm text-slate-400">Resolving weakness data benchmarks...</p>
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

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Weakness Diagnostics</h1>
          <p className="text-slate-400 text-sm font-light mt-1">Review average category performance ratings plotted on our interactive capability mapping radar.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Radar Chart Panel */}
          <div className="lg:col-span-6 glass-panel p-6 rounded-3xl border border-white/5 flex flex-col justify-between min-h-[350px]">
            <div className="flex items-center text-xs font-bold text-indigo-400 uppercase mb-4">
              <Activity className="w-4 h-4 mr-1.5" />
              <span>Capability Graph Map</span>
            </div>
            
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data.radar_data}>
                  <PolarGrid stroke="rgba(255,255,255,0.06)" />
                  <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={11} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" fontSize={9} />
                  <Radar name="Candidate" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            
            <p className="text-[10px] text-slate-400 font-light text-center">
              Scores represent weighted averages calculated from all submitted answers.
            </p>
          </div>

          {/* Diagnostic Details Panel */}
          <div className="lg:col-span-6 glass-panel p-6 rounded-3xl border border-white/5 flex flex-col justify-between space-y-6">
            <div className="space-y-4 flex-1">
              <h3 className="text-base font-bold text-slate-200">AI Diagnostic Logs</h3>
              <p className="text-xs text-slate-400 font-light">Specific items identified during simulations that need revision prior to live interviews:</p>
              
              <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2">
                {data.weaknesses.map((w, idx) => {
                  const isSuccess = w.includes("Excellent");
                  return (
                    <div 
                      key={idx} 
                      className={`
                        p-3.5 rounded-xl border flex items-start text-xs font-light leading-relaxed
                        ${isSuccess 
                          ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-400" 
                          : "bg-red-500/5 border-red-500/10 text-slate-300"}
                      `}
                    >
                      {isSuccess ? (
                        <CheckCircle className="w-4 h-4 mr-2.5 text-emerald-400 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 mr-2.5 text-red-400 flex-shrink-0" />
                      )}
                      <span>{w}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row gap-3">
              <button onClick={() => window.location.href = "/roadmap"} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 rounded-xl transition-all">
                Generate Study Roadmap
              </button>
              <button onClick={() => window.location.href = "/career"} className="flex-1 bg-white/5 hover:bg-white/10 text-indigo-400 hover:text-indigo-300 border border-white/5 text-xs font-semibold py-2.5 rounded-xl transition-all">
                Consult Career Advisor
              </button>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
};
