import React, { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { Map, Calendar, Clock, Compass, CheckSquare, Loader, Sparkles } from "lucide-react";

interface RoadmapData {
  daily_plan: string[];
  weekly_plan: string[];
  monthly_plan: string[];
}

export const LearningRoadmap: React.FC = () => {
  const [data, setData] = useState<RoadmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRoadmap = async () => {
      try {
        const res = await api.get("/analytics/roadmap");
        setData(res.data);
      } catch (err) {
        console.error(err);
        setError("Failed to generate technical roadmap. Ensure you have run some interviews first.");
      } finally {
        setLoading(false);
      }
    };
    fetchRoadmap();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
          <Loader className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm text-slate-400">Synthesizing personalized study timeline...</p>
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

  const sections = [
    { title: "Daily routines", items: data.daily_plan, icon: Clock, color: "text-indigo-400 border-indigo-500/20 bg-indigo-500/5" },
    { title: "Weekly milestones", items: data.weekly_plan, icon: Calendar, color: "text-pink-400 border-pink-500/20 bg-pink-500/5" },
    { title: "Monthly masterclasses", items: data.monthly_plan, icon: Compass, color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/5" }
  ];

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">AI Preparation Roadmap</h1>
            <p className="text-slate-400 text-sm font-light mt-1">Milestone planner compiled based on mock score deficiencies and resume benchmarks.</p>
          </div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-300 font-bold self-start sm:self-center">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Tailored</span>
          </div>
        </div>

        {/* Timeline Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <div key={sec.title} className="glass-panel p-6 rounded-3xl border border-white/5 space-y-5 h-full">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${sec.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">{sec.title}</h3>
                </div>

                <div className="space-y-3.5">
                  {sec.items.map((item, idx) => (
                    <div key={idx} className="flex items-start bg-white/5 border border-white/5 hover:border-indigo-500/10 p-3.5 rounded-2xl transition-all cursor-pointer group">
                      <div className="pt-0.5 mr-3 text-slate-500 group-hover:text-indigo-400 transition-colors">
                        <CheckSquare className="w-4 h-4" />
                      </div>
                      <p className="text-xs text-slate-300 font-light leading-relaxed leading-normal group-hover:text-slate-200">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
};
