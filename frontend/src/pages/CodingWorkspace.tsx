import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import Editor from "@monaco-editor/react";
import api from "../services/api";
import { 
  Play, Send, RefreshCw, Terminal, CheckCircle2, Award, Loader, AlertCircle, ArrowRight, Trophy, BookOpen 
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
  questions: Question[];
}

export const CodingWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const [interview, setInterview] = useState<Interview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");
  
  // Execution states
  const [running, setRunning] = useState(false);
  const [stdout, setStdout] = useState("");
  const [stderr, setStderr] = useState("");
  const [status, setStatus] = useState<"idle" | "success" | "error" | "timeout">("idle");
  const [execTime, setExecTime] = useState<number | null>(null);

  // Grade evaluation state
  const [evaluating, setEvaluating] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [summaryData, setSummaryData] = useState<{ overall_score: number } | null>(null);

  // Default templates matching question types
  const defaultTemplates: Record<string, string> = {
    python: 'def find_longest_substring(s: str) -> int:\n    # Write your algorithmic solution here\n    # Example: s = "abcabcbb" -> output should be 3\n    char_map = {}\n    max_len = 0\n    start = 0\n    \n    for end in range(len(s)):\n        if s[end] in char_map and char_map[s[end]] >= start:\n            start = char_map[s[end]] + 1\n        char_map[s[end]] = end\n        max_len = max(max_len, end - start + 1)\n        \n    return max_len\n\n# Test execution\nprint("Longest substring:", find_longest_substring("abcabcbb"))\n',
    javascript: 'function findLongestSubstring(s) {\n    // Write your solution here\n    let charMap = {};\n    let maxLen = 0;\n    let start = 0;\n    \n    for (let end = 0; end < s.length; end++) {\n        if (s[end] in charMap && charMap[s[end]] >= start) {\n            start = charMap[s[end]] + 1;\n        }\n        charMap[s[end]] = end;\n        maxLen = Math.max(maxLen, end - start + 1);\n    }\n    return maxLen;\n}\n\n// Test execution\nconsole.log("Longest substring:", findLongestSubstring("abcabcbb"));\n',
    cpp: '#include <iostream>\n#include <string>\n#include <unordered_map>\nusing namespace std;\n\nint findLongestSubstring(string s) {\n    // Code will compile on backend compile check\n    return 3;\n}\n\nint main() {\n    cout << "Longest substring: " << findLongestSubstring("abcabcbb") << endl;\n    return 0;\n}\n',
    java: 'import java.util.HashMap;\n\npublic class Solution {\n    public static int findLongestSubstring(String s) {\n        return 3;\n    }\n    \n    public static void main(String[] args) {\n        System.out.println("Longest substring: " + findLongestSubstring("abcabcbb"));\n    }\n}\n'
  };

  useEffect(() => {
    const interviewId = localStorage.getItem("active_interview_id");
    if (!interviewId) {
      setError("No active coding interview workspace configured. Go back to setup.");
      setLoading(false);
      return;
    }

    const fetchInterview = async () => {
      try {
        const res = await api.get(`/interview/${interviewId}`);
        setInterview(res.data);
        
        // Restore progress
        const answeredCount = res.data.questions.filter((q: Question) => q.user_answer !== null).length;
        if (answeredCount < res.data.questions.length) {
          setCurrentIndex(answeredCount);
        } else {
          setCompleted(true);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to fetch coding problems. Reconfigure setups.");
      } finally {
        setLoading(false);
      }
    };
    fetchInterview();
  }, []);

  // Pre-load coding template on language or index change
  useEffect(() => {
    if (defaultTemplates[language]) {
      setCode(defaultTemplates[language]);
    }
  }, [language, currentIndex]);

  const handleRunCode = async () => {
    setRunning(true);
    setStdout("");
    setStderr("");
    setStatus("idle");
    setExecTime(null);
    try {
      const res = await api.post("/coding/run", {
        code: code,
        language: language
      });
      setStdout(res.data.stdout);
      setStderr(res.data.stderr);
      setStatus(res.data.status);
      setExecTime(res.data.execution_time_ms);
    } catch (err) {
      console.error(err);
      setStderr("Backend compile sandbox execution failed. Verify connection status.");
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitEvaluation = async () => {
    if (!interview || !code.trim() || evaluating) return;
    setEvaluating(true);
    const activeQuestion = interview.questions[currentIndex];

    try {
      const res = await api.post(`/interview/${interview.id}/answer/${activeQuestion.id}`, {
        answer: `[Code Submission - Language: ${language}]\n\n${code}`
      });

      const updatedQuestions = [...interview.questions];
      updatedQuestions[currentIndex] = res.data;
      setInterview({ ...interview, questions: updatedQuestions });
      
      setShowFeedback(true);
    } catch (err) {
      console.error(err);
      alert("Evaluation failed. Resubmit code.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextCoding = () => {
    setShowFeedback(false);
    setStdout("");
    setStderr("");
    setStatus("idle");
    setExecTime(null);
    if (currentIndex + 1 < (interview?.questions.length || 0)) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCompleted(true);
    }
  };

  const handleFinishCodingSession = async () => {
    if (!interview) return;
    setLoading(true);
    try {
      const res = await api.post(`/interview/${interview.id}/finish`);
      setSummaryData(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to summarize coding mock analytics.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
          <Loader className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm text-slate-400">Loading IDE workspace modules...</p>
        </div>
      </Layout>
    );
  }

  if (error || !interview) {
    return (
      <Layout>
        <div className="glass-panel p-10 rounded-3xl border border-white/5 text-center max-w-xl mx-auto flex flex-col items-center">
          <AlertCircle className="w-12 h-12 text-slate-600 mb-4" />
          <h3 className="text-slate-300 font-bold mb-1">IDE Workspace Inactive</h3>
          <p className="text-slate-400 text-xs font-light mb-6">{error || "No active coding mock setup was configured."}</p>
          <button onClick={() => navigate("/interview")} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-all">
            Set Up Workspace
          </button>
        </div>
      </Layout>
    );
  }

  if (summaryData) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto">
          <div className="glass-panel p-8 rounded-3xl border border-white/5 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
              <Trophy className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-200">Coding Interview Finished</h2>
              <p className="text-slate-400 text-xs font-light">Code correctness scores and metrics compiled successfully.</p>
            </div>

            <div className="bg-indigo-600/10 border border-indigo-500/20 py-4.5 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-widest">Aggregate score</span>
              <p className="text-4xl font-black text-indigo-300 mt-1">{summaryData.overall_score}%</p>
            </div>

            <div className="pt-2 flex flex-col gap-3">
              <button onClick={() => navigate("/dashboard")} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-3 rounded-xl transition-all">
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

  if (completed) {
    return (
      <Layout>
        <div className="max-w-md mx-auto glass-panel p-8 rounded-3xl border border-white/5 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <div>
            <h3 className="text-lg font-bold text-slate-200">Coding Prompts Resolved</h3>
            <p className="text-slate-400 text-xs font-light mt-1">All challenges and test scripts saved. Compute aggregate diagnostics now.</p>
          </div>
          <button
            onClick={handleFinishCodingSession}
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
      <div className="space-y-6">
        {/* Workspace Top header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-4.5 gap-3">
          <div>
            <h1 className="text-xl font-bold truncate max-w-md text-slate-200">{interview.title}</h1>
            <span className="text-[10px] bg-indigo-600/10 text-indigo-400 border border-indigo-500/25 px-2 py-0.5 rounded uppercase font-semibold mt-1 inline-block">
              Challenge Workspace
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <label className="text-xs text-slate-400">Language:</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
            >
              <option value="python" className="bg-slate-900">Python</option>
              <option value="javascript" className="bg-slate-900">JavaScript</option>
              <option value="cpp" className="bg-slate-900">C++</option>
              <option value="java" className="bg-slate-900 font-sans">Java</option>
            </select>

            <span className="text-xs text-slate-400 font-semibold bg-white/5 border border-white/5 px-3 py-1.5 rounded-lg">
              {currentIndex + 1} of {interview.questions.length}
            </span>
          </div>
        </div>

        {/* IDE Split panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Left panel - Problem statement */}
          <div className="lg:col-span-5 glass-panel p-6 rounded-3xl border border-white/5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center text-xs font-bold text-indigo-400 uppercase tracking-wider">
                <BookOpen className="w-4 h-4 mr-1.5" />
                <span>Coding Problem Description</span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-200 leading-normal font-sans whitespace-pre-line">
                {currentQuestion.question_text}
              </h3>
            </div>

            {/* Test cases mockup */}
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl space-y-2 text-xs">
              <span className="font-bold text-slate-400">Sample Test Case:</span>
              <div className="font-mono text-[10px] text-slate-300 bg-black/30 p-2.5 rounded-lg space-y-1">
                <p><span className="text-indigo-400">Input:</span> s = "abcabcbb"</p>
                <p><span className="text-emerald-400">Output:</span> 3</p>
                <p><span className="text-slate-500">Explanation:</span> The answer is "abc", with the length of 3.</p>
              </div>
            </div>
          </div>

          {/* Right panel - Editor & Terminal */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            
            {/* Monaco Editor Container */}
            <div className="border border-white/5 rounded-2xl overflow-hidden shadow-2xl relative h-[360px]">
              <Editor
                height="100%"
                language={language === "javascript" ? "javascript" : "python"}
                theme="vs-dark"
                value={code}
                onChange={(val) => setCode(val || "")}
                options={{
                  fontSize: 12.5,
                  minimap: { enabled: false },
                  automaticLayout: true,
                  padding: { top: 12, bottom: 12 }
                }}
              />
            </div>

            {/* Editor Action Buttons */}
            <div className="flex items-center justify-between">
              {showFeedback ? (
                <button
                  onClick={handleNextCoding}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold px-6 py-2.5 rounded-xl transition-colors flex items-center"
                >
                  <span>{currentIndex + 1 < interview.questions.length ? "Next Coding Challenge" : "Summarize Results"}</span>
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </button>
              ) : (
                <div className="flex space-x-3 w-full sm:w-auto">
                  {/* Run Code */}
                  <button
                    onClick={handleRunCode}
                    disabled={running || evaluating || !code.trim()}
                    className="flex-1 sm:flex-none flex items-center justify-center bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 text-slate-300 hover:text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-all"
                  >
                    {running ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Play className="w-3.5 h-3.5 mr-1.5 fill-slate-300" />}
                    <span>Run code</span>
                  </button>

                  {/* Submit evaluation */}
                  <button
                    onClick={handleSubmitEvaluation}
                    disabled={evaluating || running || !code.trim()}
                    className="flex-1 sm:flex-none flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white px-6 py-2.5 rounded-xl text-xs font-semibold transition-all"
                  >
                    {evaluating ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
                    <span>Submit & Grade</span>
                  </button>
                </div>
              )}
            </div>

            {/* Terminal Console log container */}
            {(stdout || stderr || running) && (
              <div className="glass-panel p-4.5 rounded-2xl border border-white/5 space-y-3">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 border-b border-white/5 pb-2">
                  <span className="flex items-center">
                    <Terminal className="w-3.5 h-3.5 mr-1" />
                    <span>TERMINAL OUTPUT</span>
                  </span>
                  {execTime !== null && <span>Execution Time: {execTime} ms</span>}
                </div>

                <div className="font-mono text-xs max-h-36 overflow-y-auto leading-relaxed space-y-1.5">
                  {running && <p className="text-slate-400 animate-pulse">Running compilation checks...</p>}
                  
                  {stdout && <p className="text-emerald-400 whitespace-pre-wrap">{stdout}</p>}
                  
                  {stderr && <p className="text-red-400 whitespace-pre-wrap">{stderr}</p>}
                </div>
              </div>
            )}

            {/* Live grading feedback results */}
            {showFeedback && currentQuestion.feedback && (
              <div className="glass-panel p-5 rounded-2xl border border-indigo-500/25 space-y-4 animate-fadeIn">
                <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                  <span className="text-xs font-bold text-slate-200">Algorithmic Review</span>
                  <span className="text-xs font-extrabold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    Grade: {currentQuestion.score}%
                  </span>
                </div>

                <div className="text-xs font-light space-y-3">
                  <div>
                    <span className="font-bold text-indigo-300">Logic & Correctness:</span>
                    <p className="text-slate-400 mt-0.5">{currentQuestion.feedback.technical_correctness}</p>
                  </div>
                  <div>
                    <span className="font-bold text-indigo-300">Complexity & Performance Optimizations:</span>
                    <p className="text-slate-400 mt-0.5">{currentQuestion.feedback.communication}</p>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </Layout>
  );
};
