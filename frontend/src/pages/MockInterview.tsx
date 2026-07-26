import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { jsPDF } from "jspdf";
import Editor from "@monaco-editor/react";
import { 
  ArrowRight, CheckCircle, Loader, MessageSquare, Award, AlertTriangle, AlertCircle, ArrowLeft, Trophy, Download 
} from "lucide-react";

interface Question {
  id: string;
  question_text: string;
  category: string;
  sample_solution?: string;
  user_answer?: string;
  score: number;
  feedback?: {
    score: number;
    grammar: string;
    confidence: string;
    technical_correctness: string;
    communication: string;
    completeness: string;
    suggestions: string[];
  };
}

interface Interview {
  id: string;
  title: string;
  job_role: string;
  company_name: string;
  difficulty: string;
  mode: string;
  questions: Question[];
}

export const MockInterview: React.FC = () => {
  const navigate = useNavigate();
  const [interview, setInterview] = useState<Interview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  
  // Show grading feedback state
  const [showFeedback, setShowFeedback] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [summaryData, setSummaryData] = useState<{ overall_score: number; weakness_analysis: any } | null>(null);
  const [language, setLanguage] = useState("python");

  useEffect(() => {
    const interviewId = localStorage.getItem("active_interview_id");
    if (!interviewId) {
      setError("No active interview session found. Please configure setup first.");
      setLoading(false);
      return;
    }

    const fetchInterview = async () => {
      try {
        const res = await api.get(`/interview/${interviewId}`);
        setInterview(res.data);
        
        // Restore progress if some questions are already answered
        const answeredCount = res.data.questions.filter((q: Question) => q.user_answer !== null).length;
        if (answeredCount < res.data.questions.length) {
          setCurrentIndex(answeredCount);
        } else {
          setCompleted(true);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to retrieve interview questions. Start a new setup.");
      } finally {
        setLoading(false);
      }
    };
    fetchInterview();
  }, []);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interview || !answer.trim() || submitting) return;

    setSubmitting(true);
    const activeQuestion = interview.questions[currentIndex];

    try {
      const res = await api.post(`/interview/${interview.id}/answer/${activeQuestion.id}`, {
        answer: answer
      });

      // Update question object locally with answer and feedback
      const updatedQuestions = [...interview.questions];
      updatedQuestions[currentIndex] = res.data;
      setInterview({ ...interview, questions: updatedQuestions });
      
      setShowFeedback(true);
      setAnswer("");
    } catch (err) {
      console.error(err);
      alert("Submission failed. Please resubmit.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    setShowFeedback(false);
    if (currentIndex + 1 < (interview?.questions.length || 0)) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCompleted(true);
    }
  };

  const handleFinishSession = async () => {
    if (!interview) return;
    setLoading(true);
    try {
      const res = await api.post(`/interview/${interview.id}/finish`);
      setSummaryData(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to compile final score metrics.");
    } finally {
      setLoading(false);
    }
  };

  const downloadReportPdf = () => {
    if (!interview) return;
    
    const doc = new jsPDF();
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(99, 102, 241);
    doc.text("PrepAI Performance Review Report", 20, 20);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 27);
    doc.text(`Interview Session ID: ${interview.id}`, 20, 32);
    
    doc.setDrawColor(226, 232, 240);
    doc.line(20, 36, 190, 36);
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text("Session Metadata", 20, 44);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Title: ${interview.title}`, 20, 50);
    doc.text(`Target Job Role: ${interview.job_role}`, 20, 55);
    doc.text(`Aggregate Score: ${summaryData?.overall_score ?? 0}%`, 20, 60);
    
    doc.line(20, 66, 190, 66);
    
    let yOffset = 74;
    interview.questions.forEach((q, idx) => {
      if (yOffset > 250) {
        doc.addPage();
        yOffset = 20;
      }
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text(`Question ${idx + 1}: ${q.question_text.substring(0, 75)}...`, 20, yOffset);
      yOffset += 6;
      
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      
      const parsedAns = q.user_answer ? q.user_answer.substring(0, 100) : "No answer registered";
      doc.text(`Your Answer: ${parsedAns}...`, 20, yOffset);
      yOffset += 5;
      
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(99, 102, 241);
      doc.text(`Score: ${q.score}%`, 20, yOffset);
      
      if (q.feedback?.suggestions) {
        yOffset += 5;
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(100, 116, 139);
        const suggestion = q.feedback.suggestions[0] || "Focus on metrics.";
        doc.text(`Critique: ${suggestion}`, 20, yOffset);
      }
      
      yOffset += 12;
    });
    
    doc.save(`PrepAI_Interview_Report_${interview.id.substring(0, 8)}.pdf`);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
          <Loader className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm text-slate-400">Loading interview simulator configurations...</p>
        </div>
      </Layout>
    );
  }

  if (error || !interview) {
    return (
      <Layout>
        <div className="glass-panel p-10 rounded-3xl border border-white/5 text-center max-w-xl mx-auto flex flex-col items-center">
          <AlertCircle className="w-12 h-12 text-slate-600 mb-4" />
          <h3 className="text-slate-300 font-bold mb-1">Session Inactive</h3>
          <p className="text-slate-400 text-xs font-light leading-relaxed mb-6">{error || "No active interview session is configured."}</p>
          <button onClick={() => navigate("/interview")} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-all">
            Configure Interview Setup
          </button>
        </div>
      </Layout>
    );
  }

  // Summary View
  if (summaryData) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto space-y-6">
          <div className="glass-panel p-8 rounded-3xl border border-white/5 text-center space-y-6 shadow-2xl relative overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>

            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
              <Trophy className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-200">Simulation Finished</h2>
              <p className="text-slate-400 text-xs font-light">Performance ratings have been aggregated in your leaderboard score.</p>
            </div>

            {/* Score box */}
            <div className="bg-indigo-600/10 border border-indigo-500/20 py-4.5 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-widest">Aggregate Score</span>
              <p className="text-4xl font-black text-indigo-300 mt-1">{summaryData.overall_score}%</p>
            </div>

            {/* Badges unlocked prompt */}
            <div className="text-left bg-white/5 border border-white/5 p-4 rounded-xl space-y-2">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-300 uppercase">
                <Award className="w-4 h-4 text-emerald-400" />
                <span>Achievements Check</span>
              </div>
              <p className="text-[10px] text-slate-400 font-light leading-relaxed">
                Completed simulation points successfully saved. Streaks have updated. Head to the leaderboard dashboard to view unlocked medals.
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-3">
              <button onClick={downloadReportPdf} className="w-full bg-indigo-600 text-white text-xs font-semibold py-3 rounded-xl transition-all flex items-center justify-center space-x-1.5 shadow-lg shadow-indigo-600/10">
                <Download className="w-4 h-4" />
                <span>Download PDF Report</span>
              </button>
              <button onClick={() => navigate("/dashboard")} className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold py-3 rounded-xl transition-all">
                Return to Dashboard
              </button>
              <button onClick={() => navigate("/weaknesses")} className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold py-3 rounded-xl transition-all">
                Check Weakness Index
              </button>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Pre-Summary completed screen
  if (completed) {
    return (
      <Layout>
        <div className="max-w-md mx-auto glass-panel p-8 rounded-3xl border border-white/5 text-center space-y-5">
          <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto" />
          <div>
            <h3 className="text-lg font-bold text-slate-200">Questions Answered</h3>
            <p className="text-slate-400 text-xs font-light mt-1">All simulation prompt logs completed. Aggregate performance scoring is compiled on submit.</p>
          </div>
          <button
            onClick={handleFinishSession}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-3 rounded-xl shadow-lg transition-colors"
          >
            Compute Diagnostic Results
          </button>
        </div>
      </Layout>
    );
  }

  const currentQuestion = interview.questions[currentIndex];

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header Metadata */}
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <h1 className="text-2xl font-black truncate max-w-lg">{interview.title}</h1>
            <p className="text-xs text-indigo-400 font-semibold uppercase mt-0.5">{interview.job_role} Role Play</p>
          </div>
          <span className="text-xs text-slate-400 font-semibold bg-white/5 border border-white/5 px-3.5 py-1.5 rounded-full">
            Question {currentIndex + 1} of {interview.questions.length}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Question Input Workspace */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-5">
              <div className="flex items-center space-x-2 text-xs font-bold text-indigo-400 uppercase">
                <MessageSquare className="w-4 h-4" />
                <span>Interviewer Question</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-100 leading-relaxed font-sans">
                {currentQuestion.question_text}
              </h3>
            </div>

            {!showFeedback ? (
              <form onSubmit={handleSubmitAnswer} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Provide Your Answer</label>
                  {currentQuestion.category === "coding" ? (
                    <div className="border border-white/5 rounded-2xl overflow-hidden bg-slate-950/40 p-2">
                      <div className="flex justify-between items-center px-4 py-2 border-b border-white/5 mb-2">
                        <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Monaco Interactive Code Editor</span>
                        <select 
                          className="bg-slate-900 border border-white/10 text-slate-300 text-[10px] px-2.5 py-1 rounded focus:outline-none"
                          value={language}
                          onChange={(e) => setLanguage(e.target.value)}
                        >
                          <option value="python">Python</option>
                          <option value="javascript">JavaScript</option>
                        </select>
                      </div>
                      <Editor 
                        height="260px"
                        language={language}
                        theme="vs-dark"
                        value={answer}
                        onChange={(value) => setAnswer(value || "")}
                        options={{
                          minimap: { enabled: false },
                          fontSize: 12,
                          lineNumbers: "on",
                          automaticLayout: true,
                          scrollbar: { vertical: "hidden" }
                        }}
                      />
                    </div>
                  ) : (
                    <textarea 
                      rows={8}
                      required
                      placeholder="Type your structured technical or behavioral answer here... Use details and frameworks like STAR for behavioral inputs."
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-2xl px-4 py-3.5 text-xs sm:text-sm text-slate-200 focus:outline-none transition-colors resize-none font-light leading-relaxed"
                    />
                  )}
                </div>

                <div className="flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => navigate("/interview")}
                    className="flex items-center text-xs text-slate-400 hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                    <span>Exit Simulator</span>
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !answer.trim()}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-white text-xs font-semibold px-6 py-3 rounded-xl transition-all flex items-center space-x-1.5"
                  >
                    {submitting ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        <span>Grading Answer...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Answer</span>
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-emerald-500/5 border border-emerald-500/10 p-5 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-xs font-bold text-emerald-400 uppercase">
                    <CheckCircle className="w-4 h-4 mr-1.5" />
                    <span>Grading Recorded Successfully</span>
                  </div>
                  <button
                    onClick={handleNext}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold px-5 py-2 rounded-lg transition-colors flex items-center"
                  >
                    <span>{currentIndex + 1 < interview.questions.length ? "Next Question" : "View Results Summary"}</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Real-time feedback overlay */}
          <div className="lg:col-span-1">
            {!showFeedback ? (
              <div className="glass-panel p-6 rounded-3xl border border-white/5 text-center py-12 text-slate-500 h-full flex flex-col items-center justify-center">
                <Award className="w-10 h-10 mb-3 text-slate-600" />
                <h4 className="text-xs font-bold text-slate-400">Live Evaluation Dashboard</h4>
                <p className="text-[10px] font-light max-w-[200px] mt-1 leading-normal">Submit your answer to check correctness scores and optimizer suggestion bullet logs.</p>
              </div>
            ) : (
              <div className="glass-panel p-5 rounded-3xl border border-indigo-500/20 space-y-5 animate-fadeIn">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <span className="text-xs font-bold text-slate-200">Evaluation Index</span>
                  <span className={`text-base font-black ${currentQuestion.score >= 80 ? "text-emerald-400" : currentQuestion.score >= 60 ? "text-amber-400" : "text-red-400"}`}>
                    Score: {currentQuestion.score}%
                  </span>
                </div>

                {currentQuestion.feedback && (
                  <div className="space-y-4 text-xs font-light leading-relaxed">
                    {/* Correctness */}
                    <div>
                      <span className="font-bold text-slate-300">Technical Correctness:</span>
                      <p className="text-slate-400 mt-0.5">{currentQuestion.feedback.technical_correctness}</p>
                    </div>

                    {/* Completeness */}
                    <div>
                      <span className="font-bold text-slate-300">Completeness:</span>
                      <p className="text-slate-400 mt-0.5">{currentQuestion.feedback.completeness}</p>
                    </div>

                    {/* Suggestions */}
                    <div className="space-y-1">
                      <span className="font-bold text-slate-300 flex items-center">
                        <AlertTriangle className="w-3.5 h-3.5 mr-1 text-indigo-400" />
                        <span>Actionable Optimization:</span>
                      </span>
                      <ul className="list-disc pl-4 space-y-1 text-slate-400">
                        {currentQuestion.feedback.suggestions.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </Layout>
  );
};
