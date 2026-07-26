import React, { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { Compass, BookOpen, Laptop, ShieldCheck, ChevronRight, Loader } from "lucide-react";

interface AdvisorData {
  suggested_courses: string[];
  suggested_books: string[];
  suggested_projects: string[];
  certifications: string[];
  career_path_tips: string[];
}

export const CareerAdvisor: React.FC = () => {
  const [data, setData] = useState<AdvisorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAdvice = async () => {
      try {
        const res = await api.get("/analytics/career-advice");
        setData(res.data);
      } catch (err) {
        console.error(err);
        setError("Failed to fetch advice report. Upload a resume first.");
      } finally {
        setLoading(false);
      }
    };
    fetchAdvice();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <Loader className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
          <p className="text-sm text-slate-400">Consulting AI Career Expert modules...</p>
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
          <h1 className="text-3xl font-extrabold tracking-tight">AI Career Advisor</h1>
          <p className="text-slate-400 text-sm font-light mt-1">Receive customized suggestions on course subjects, technical reading, portfolio projects, and credentials matching your profile.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Courses */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center">
              <Laptop className="w-4 h-4 mr-2 text-indigo-400" />
              <span>Recommended Online Studies</span>
            </h3>
            <ul className="space-y-2.5">
              {data.suggested_courses.map((c, i) => (
                <li key={i} className="flex items-start text-xs font-light text-slate-300">
                  <ChevronRight className="w-4 h-4 text-indigo-400 mr-1.5 flex-shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Reading */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center">
              <BookOpen className="w-4 h-4 mr-2 text-pink-400" />
              <span>Technical Reading Materials</span>
            </h3>
            <ul className="space-y-2.5">
              {data.suggested_books.map((b, i) => (
                <li key={i} className="flex items-start text-xs font-light text-slate-300">
                  <ChevronRight className="w-4 h-4 text-pink-400 mr-1.5 flex-shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Projects */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center">
              <Compass className="w-4 h-4 mr-2 text-emerald-400" />
              <span>Portfolio Projects to Build</span>
            </h3>
            <ul className="space-y-2.5">
              {data.suggested_projects.map((p, i) => (
                <li key={i} className="flex items-start text-xs font-light text-slate-300">
                  <ChevronRight className="w-4 h-4 text-emerald-400 mr-1.5 flex-shrink-0" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Certs & Advices */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center">
              <ShieldCheck className="w-4 h-4 mr-2 text-purple-400" />
              <span>Advised Industry Credentials</span>
            </h3>
            <ul className="space-y-2.5">
              {data.certifications.map((cert, i) => (
                <li key={i} className="flex items-start text-xs font-light text-slate-300">
                  <ChevronRight className="w-4 h-4 text-purple-400 mr-1.5 flex-shrink-0" />
                  <span>{cert}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* General Career Pathing advice */}
        <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
          <h3 className="text-sm font-bold text-slate-200">Long-term Career Path Recommendations</h3>
          <div className="space-y-3">
            {data.career_path_tips.map((tip, i) => (
              <p key={i} className="text-xs font-light text-slate-400 leading-relaxed pl-4 border-l-2 border-indigo-500/30">
                {tip}
              </p>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
};
