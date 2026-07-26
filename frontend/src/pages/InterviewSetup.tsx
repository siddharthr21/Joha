import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { HelpCircle, Play, ShieldAlert, Cpu, Sparkles, Check } from "lucide-react";

export const InterviewSetup: React.FC = () => {
  const navigate = useNavigate();

  const [company, setCompany] = useState("Google");
  const [customCompany, setCustomCompany] = useState("");
  const [role, setRole] = useState("Software Engineer");
  const [customRole, setCustomRole] = useState("");
  const [difficulty, setDifficulty] = useState("Mid");
  const [type, setType] = useState("Technical");
  const [mode, setMode] = useState("text"); // text, voice, coding
  const [customSkills, setCustomSkills] = useState("");
  const [questionCount, setQuestionCount] = useState(7);

  const [loading, setLoading] = useState(false);

  const companiesList = ["Google", "Amazon", "Microsoft", "Meta", "Apple", "Infosys", "TCS", "Wipro", "Other"];
  const rolesList = ["Software Engineer", "Frontend Developer", "Backend Developer", "Full Stack Developer", "Data Scientist", "Product Manager", "System Architect", "Other"];
  const typesList = ["Technical", "Behavioral", "HR", "Coding", "Managerial"];

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const finalCompany = company === "Other" ? customCompany : company;
    const finalRole = role === "Other" ? customRole : role;

    try {
      // Setup the session on the backend
      const res = await api.post("/interview/setup", {
        company_name: finalCompany || "General",
        job_role: finalRole,
        interview_type: type,
        difficulty: difficulty,
        mode: mode,
        custom_skills: customSkills || null,
        question_count: questionCount
      });

      const interviewData = res.data;
      localStorage.setItem("active_interview_id", interviewData.id);

      // Route based on selected simulation mode
      if (mode === "coding") {
        navigate("/coding");
      } else if (mode === "voice") {
        navigate("/interview/voice");
      } else {
        navigate("/interview/session");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to initiate interview setup. Ensure API connectivity is operational.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">AI Interview Simulator</h1>
          <p className="text-slate-400 text-sm font-light mt-1">Configure parameters to launch custom technical, behavioral, HR, or coding mock interviews.</p>
        </div>

        <div className="max-w-3xl glass-panel p-6 sm:p-8 rounded-3xl border border-white/5 shadow-2xl relative">
          <div className="absolute top-4 right-4 text-indigo-500 animate-pulse">
            <Sparkles className="w-5 h-5" />
          </div>

          <form onSubmit={handleStart} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Target Company */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Target Company</label>
                <select
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 focus:outline-none transition-colors"
                >
                  {companiesList.map((c) => (
                    <option key={c} value={c} className="bg-slate-900 text-slate-300">{c}</option>
                  ))}
                </select>
                {company === "Other" && (
                  <input
                    type="text"
                    required
                    placeholder="Enter custom company name"
                    value={customCompany}
                    onChange={(e) => setCustomCompany(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none transition-colors mt-2"
                  />
                )}
              </div>

              {/* Target Job Role */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Target Job Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 focus:outline-none transition-colors"
                >
                  {rolesList.map((r) => (
                    <option key={r} value={r} className="bg-slate-900 text-slate-300">{r}</option>
                  ))}
                </select>
                {role === "Other" && (
                  <input
                    type="text"
                    required
                    placeholder="Enter custom role title"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none transition-colors mt-2"
                  />
                )}
              </div>

              {/* Difficulty Level */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Difficulty Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {["Entry", "Mid", "Senior"].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`
                        py-2.5 rounded-xl border text-xs font-semibold transition-all
                        ${difficulty === level
                          ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10"
                          : "bg-white/5 border-white/5 text-slate-400 hover:text-white"}
                      `}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interview Category Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Interview Type</label>
                <select
                  value={type}
                  onChange={(e) => {
                    const selectedType = e.target.value;
                    setType(selectedType);
                    // Autofill coding mode if Coding interview is selected
                    if (selectedType === "Coding") {
                      setMode("coding");
                    } else if (mode === "coding") {
                      setMode("text");
                    }
                  }}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 focus:outline-none transition-colors"
                >
                  {typesList.map((t) => (
                    <option key={t} value={t} className="bg-slate-900 text-slate-300">{t}</option>
                  ))}
                </select>
              </div>

              {/* Interactive Simulation Mode */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-300">Interactive Simulation Mode</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { key: "text", title: "Text Chat Q&A", desc: "Interactive messaging feedback" },
                    { key: "voice", title: "Voice & Speech", desc: "Speak answers via microphone" },
                    { key: "coding", title: "Coding Workspace", desc: "Embedded editor execution" }
                  ].map((item) => {
                    const isSelected = mode === item.key;
                    // Disable coding mode selection if type is not coding (to maintain correct experience)
                    const isDisabled = type === "Coding" && item.key !== "coding";
                    
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setMode(item.key)}
                        className={`
                          p-4 rounded-2xl border text-left flex flex-col justify-between transition-all select-none
                          ${isDisabled ? "opacity-30 cursor-not-allowed bg-transparent border-white/5" : ""}
                          ${isSelected && !isDisabled
                            ? "bg-indigo-600/10 border-indigo-500 text-slate-200"
                            : "bg-white/5 border-white/5 text-slate-400 hover:text-white"}
                        `}
                      >
                        <div className="flex justify-between items-center w-full mb-1">
                          <span className="text-xs font-bold text-slate-200">{item.title}</span>
                          {isSelected && !isDisabled && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                        </div>
                        <span className="text-[10px] text-slate-500 leading-normal">{item.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Focus Skills */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-300">Specific Focus Topics / Skills (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Docker, System Architecture, AWS S3, SQL Joins"
                  value={customSkills}
                  onChange={(e) => setCustomSkills(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none transition-colors"
                />
              </div>

              {/* Question Count Slider */}
              <div className="space-y-2 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-300 flex justify-between">
                  <span>Number of Interview Questions</span>
                  <span className="text-indigo-400 font-bold">{questionCount} Questions</span>
                </label>
                <div className="flex items-center space-x-4 bg-white/5 border border-white/5 px-4 py-3 rounded-xl">
                  <span className="text-xs text-slate-500 font-bold">5</span>
                  <input 
                    type="range" 
                    min="5" 
                    max="10" 
                    value={questionCount}
                    onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                    className="flex-1 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                  />
                  <span className="text-xs text-slate-500 font-bold">10</span>
                </div>
              </div>

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-white font-semibold py-3 rounded-2xl shadow-xl transition-all flex items-center justify-center space-x-1.5 active:scale-[0.99] mt-4"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{loading ? "Generating tailored questions..." : "Launch Simulation Session"}</span>
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
};
