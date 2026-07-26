import React, { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { 
  Sparkles, CheckCircle2, AlertTriangle, AlertCircle, Copy, Check, Loader, RefreshCw 
} from "lucide-react";

interface WeakBullet {
  original: string;
  issue: string;
  suggestion: string;
}

interface AtsAnalysis {
  ats_score: number;
  missing_keywords: string[];
  weak_bullet_points: WeakBullet[];
  formatting_issues: string[];
  grammar_and_typos: string[];
  general_suggestions: string[];
}

interface ResumeData {
  id: string;
  filename: string;
  ats_score: number;
  ats_analysis: AtsAnalysis;
}

export const AtsAnalysis: React.FC = () => {
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Bullet Optimizer States
  const [customBullet, setCustomBullet] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [optimizing, setOptimizing] = useState(false);
  const [optimizedResult, setOptimizedResult] = useState<{ original: string; improved: string; explanation: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchLatestResume = async () => {
      try {
        const res = await api.get("/resume/my-resumes");
        if (res.data && res.data.length > 0) {
          setResume(res.data[0]); // Load their latest parsed resume
        }
      } catch (err) {
        console.error(err);
        setError("Failed to fetch resume diagnostic reports. Upload a resume first.");
      } finally {
        setLoading(false);
      }
    };
    fetchLatestResume();
  }, []);

  const handleOptimizeCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customBullet) return;
    setOptimizing(true);
    setOptimizedResult(null);
    try {
      const res = await api.post("/resume/improve", {
        bullet_point: customBullet,
        job_title: targetRole || "Software Engineer"
      });
      setOptimizedResult(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to optimize bullet. Try again.");
    } finally {
      setOptimizing(false);
    }
  };

  const copyToClipboard = () => {
    if (!optimizedResult) return;
    navigator.clipboard.writeText(optimizedResult.improved);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
          <Loader className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm text-slate-400">Compiling ATS grading outputs...</p>
        </div>
      </Layout>
    );
  }

  if (error || !resume) {
    return (
      <Layout>
        <div className="glass-panel p-10 rounded-3xl border border-white/5 text-center max-w-xl mx-auto flex flex-col items-center">
          <AlertCircle className="w-12 h-12 text-slate-600 mb-4" />
          <h3 className="text-slate-300 font-bold mb-1">No ATS Data Available</h3>
          <p className="text-slate-400 text-xs font-light leading-relaxed mb-6">You must upload your resume PDF/DOCX first so the system can run optimization metrics.</p>
          <button onClick={() => window.location.href = "/resume"} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-all">
            Upload Resume
          </button>
        </div>
      </Layout>
    );
  }

  const analysis = resume.ats_analysis;

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">ATS Resume Diagnostics</h1>
          <p className="text-slate-400 text-sm font-light mt-1">Review keyword benchmarks, correct formatting errors, and optimize resume bullet achievements.</p>
        </div>

        {/* ATS Score Circular Gauge */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 flex flex-col items-center justify-center glass-panel p-8 rounded-3xl border border-white/5 relative">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">ATS Benchmark Grade</h3>
            
            {/* Circle Ring */}
            <div className="relative w-40 h-40 flex items-center justify-center mb-6">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="80" cy="80" r="70" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="8" fill="transparent" />
                <circle cx="80" cy="80" r="70" stroke="#6366f1" strokeWidth="8" fill="transparent" 
                        strokeDasharray={439.8} 
                        strokeDashoffset={439.8 - (439.8 * analysis.ats_score) / 100}
                        strokeLinecap="round"
                        className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-4xl font-black text-slate-100">{analysis.ats_score}%</span>
                <span className="text-[9px] text-slate-400 tracking-wider uppercase font-semibold mt-1">
                  {analysis.ats_score >= 80 ? "Optimized" : analysis.ats_score >= 60 ? "Improve" : "Weak"}
                </span>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 text-center font-light leading-relaxed max-w-[200px]">
              Scored based on keyword coverage, phrasing metrics, and structural alignments.
            </p>
          </div>

          {/* Missing Keywords & Formats */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
              <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center">
                <Sparkles className="w-4 h-4 mr-2" />
                <span>Recommended Missing Keywords</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {analysis.missing_keywords && analysis.missing_keywords.length > 0 ? (
                  analysis.missing_keywords.map((kw, i) => (
                    <span key={i} className="bg-indigo-500/10 border border-indigo-500/15 text-indigo-300 text-xs px-3 py-1 rounded-full font-medium">
                      + {kw}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic">Excellent! Keyword matches are well distributed.</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Formatting */}
              <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-3">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1.5" />
                  <span>Formatting & Dates</span>
                </h4>
                <ul className="space-y-2 text-xs text-slate-400 font-light">
                  {analysis.formatting_issues.map((f, i) => (
                    <li key={i} className="flex items-start">
                      <span className="text-amber-400 mr-2">•</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Grammar */}
              <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-3">
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center">
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  <span>Grammar & Typo Veracity</span>
                </h4>
                <ul className="space-y-2 text-xs text-slate-400 font-light">
                  {analysis.grammar_and_typos.map((g, i) => (
                    <li key={i} className="flex items-start">
                      <span className="text-emerald-400 mr-2">•</span>
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* AI Bullet Improver Sandbox */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
          <div className="lg:col-span-1 glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200">AI Bullet Point Optimizer</h3>
            <p className="text-xs text-slate-400 font-light">Paste a weak resume bullet point below to rewrite it professionally using recruiter-focused metrics.</p>
            
            <form onSubmit={handleOptimizeCustom} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-400">Target Job Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Senior Software Engineer"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-400">Bullet Description</label>
                <textarea 
                  rows={4}
                  required
                  placeholder="e.g. Worked with React team and helped write some components."
                  value={customBullet}
                  onChange={(e) => setCustomBullet(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none transition-colors resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={optimizing || !customBullet}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-white text-xs font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center space-x-1.5"
              >
                {optimizing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Optimizing...</span>
                  </>
                ) : (
                  <span>Improve Accomplishment</span>
                )}
              </button>
            </form>
          </div>

          {/* Optimized Output Card */}
          <div className="lg:col-span-2 flex flex-col justify-between glass-panel p-6 rounded-3xl border border-white/5 min-h-[300px]">
            {!optimizedResult ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500">
                <Sparkles className="w-10 h-10 mb-3 text-slate-600" />
                <h4 className="text-xs font-bold text-slate-400">Optimizer Sandbox Active</h4>
                <p className="text-[10px] font-light max-w-xs mt-1">Submit a bullet point on the left or select a parsed recommendation below to view rewrites.</p>
              </div>
            ) : (
              <div className="space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Original */}
                  <div className="bg-red-500/5 border border-red-500/10 p-4 rounded-2xl">
                    <span className="text-[9px] uppercase font-bold text-red-400 tracking-wider">Before</span>
                    <p className="text-xs text-slate-400 mt-1">{optimizedResult.original}</p>
                  </div>

                  {/* Improved */}
                  <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-2xl relative">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] uppercase font-bold text-emerald-400 tracking-wider">After (XYZ Metric Driven)</span>
                        <p className="text-xs text-slate-200 font-medium mt-1 leading-relaxed">{optimizedResult.improved}</p>
                      </div>
                      <button 
                        onClick={copyToClipboard}
                        className="ml-3 p-1.5 rounded bg-white/5 border border-white/5 text-slate-400 hover:text-white transition-colors"
                        title="Copy to Clipboard"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Reason */}
                  <div className="px-1 text-xs">
                    <span className="font-bold text-indigo-300">Recruiter Insights:</span>
                    <p className="text-slate-400 font-light mt-1 leading-relaxed">{optimizedResult.explanation}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* List of pre-detected weak bullet points */}
        <div className="glass-panel p-6 rounded-3xl border border-white/5">
          <h3 className="text-sm font-bold text-slate-200 mb-4">Detected Weak Bullets to Optimize</h3>
          {analysis.weak_bullet_points && analysis.weak_bullet_points.length > 0 ? (
            <div className="divide-y divide-white/5">
              {analysis.weak_bullet_points.map((wb, index) => (
                <div key={index} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center space-x-2 text-[10px] text-red-400 font-semibold uppercase">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Issue: {wb.issue}</span>
                    </div>
                    <p className="text-xs text-slate-300 font-light leading-relaxed">{wb.original}</p>
                  </div>
                  <button
                    onClick={() => {
                      setCustomBullet(wb.original);
                      setTargetRole(resume.filename.split("_")[0] || "");
                    }}
                    className="self-start sm:self-center bg-white/5 hover:bg-white/10 text-indigo-400 hover:text-indigo-300 border border-white/5 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap"
                  >
                    Load into Sandbox
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No weak bullet points identified in this resume.</p>
          )}
        </div>
      </div>
    </Layout>
  );
};
