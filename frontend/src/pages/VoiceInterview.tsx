import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { AudioVisualizer } from "../components/AudioVisualizer";
import api from "../services/api";
import { jsPDF } from "jspdf";
import { 
  Volume2, Mic, MicOff, Play, CheckCircle, Loader, MessageCircle, AlertCircle, Award, Trophy, ArrowRight, Download 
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
    suggestions: string[];
    technical_correctness: string;
  };
}

interface Interview {
  id: string;
  title: string;
  job_role: string;
  questions: Question[];
}

export const VoiceInterview: React.FC = () => {
  const navigate = useNavigate();
  const [interview, setInterview] = useState<Interview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [spokenAnswer, setSpokenAnswer] = useState("");
  
  // Voice API Control States
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [summaryData, setSummaryData] = useState<{ overall_score: number } | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const interviewId = localStorage.getItem("active_interview_id");
    if (!interviewId) {
      setError("No active voice interview found. Configure setups first.");
      setLoading(false);
      return;
    }

    const fetchInterview = async () => {
      try {
        const res = await api.get(`/interview/${interviewId}`);
        setInterview(res.data);
        
        // Match current index to progress
        const answeredCount = res.data.questions.filter((q: Question) => q.user_answer !== null).length;
        if (answeredCount < res.data.questions.length) {
          setCurrentIndex(answeredCount);
        } else {
          setCompleted(true);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load voice questions. Restart setups.");
      } finally {
        setLoading(false);
      }
    };
    fetchInterview();

    // Configure Web Speech API Recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setSpokenAnswer(transcript);
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error", e);
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Automatically speak the question aloud when it loads
  useEffect(() => {
    if (interview && !completed && !showFeedback) {
      speakQuestion(interview.questions[currentIndex].question_text);
    }
  }, [currentIndex, interview, completed, showFeedback]);

  const speakQuestion = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    
    window.speechSynthesis.cancel(); // clear queue
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Choose professional english voice if available
    const voices = window.speechSynthesis.getVoices();
    const googleVoice = voices.find(v => v.name.includes("Google US English") || v.name.includes("Natural"));
    if (googleVoice) utterance.voice = googleVoice;
    
    utterance.rate = 1.0;
    
    utterance.onstart = () => {
      setIsSpeaking(true);
      // Stop recording if speaking
      if (isRecording) stopRecording();
    };
    
    utterance.onend = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const startRecording = () => {
    if (!recognitionRef.current) {
      alert("Web Speech Recognition is not supported by your browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setSpokenAnswer("");
    setIsRecording(true);
    recognitionRef.current.start();
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmitVoiceAnswer = async () => {
    if (!interview || !spokenAnswer.trim() || submitting) return;
    stopRecording();
    setSubmitting(true);

    const activeQuestion = interview.questions[currentIndex];

    try {
      const res = await api.post(`/interview/${interview.id}/answer/${activeQuestion.id}`, {
        answer: spokenAnswer
      });

      const updatedQuestions = [...interview.questions];
      updatedQuestions[currentIndex] = res.data;
      setInterview({ ...interview, questions: updatedQuestions });
      
      setShowFeedback(true);
    } catch (err) {
      console.error(err);
      alert("Failed to submit voice recording feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextVoice = () => {
    setShowFeedback(false);
    setSpokenAnswer("");
    if (currentIndex + 1 < (interview?.questions.length || 0)) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCompleted(true);
    }
  };

  const handleFinishVoiceSession = async () => {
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
    doc.text(`Aggregate Score: ${summaryData?.overall_score ?? 0}%`, 20, 55);
    
    doc.line(20, 61, 190, 61);
    
    let yOffset = 69;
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
      doc.text(`Your Voice Answer: ${parsedAns}...`, 20, yOffset);
      yOffset += 5;
      
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(99, 102, 241);
      doc.text(`Score: ${q.score}%`, 20, yOffset);
      
      if (q.feedback?.suggestions) {
        yOffset += 5;
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(100, 116, 139);
        const suggestion = q.feedback.suggestions[0] || "Focus on speed and clarity.";
        doc.text(`Critique: ${suggestion}`, 20, yOffset);
      }
      
      yOffset += 12;
    });
    
    doc.save(`PrepAI_Voice_Report_${interview.id.substring(0, 8)}.pdf`);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <Loader className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
          <p className="text-sm text-slate-400">Booting voice recognition core...</p>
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
          <p className="text-slate-400 text-xs font-light mb-6">{error || "No active voice mock configured."}</p>
          <button onClick={() => navigate("/interview")} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-all">
            Set Up Interview
          </button>
        </div>
      </Layout>
    );
  }

  // Summary View
  if (summaryData) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto">
          <div className="glass-panel p-8 rounded-3xl border border-white/5 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
              <Trophy className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-200">Voice Simulation Complete</h2>
              <p className="text-slate-400 text-xs font-light">Your voice response metrics have been analyzed.</p>
            </div>

            <div className="bg-indigo-600/10 border border-indigo-500/20 py-4.5 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-widest">Aggregate Score</span>
              <p className="text-4xl font-black text-indigo-300 mt-1">{summaryData.overall_score}%</p>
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
            <h3 className="text-lg font-bold text-slate-200">Voice Simulation Done</h3>
            <p className="text-slate-400 text-xs font-light mt-1">All spoken answers registered. Compile results now.</p>
          </div>
          <button
            onClick={handleFinishVoiceSession}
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
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <h1 className="text-2xl font-black truncate max-w-lg">{interview.title}</h1>
            <p className="text-xs text-indigo-400 font-semibold uppercase mt-0.5">Voice Mode Enabled</p>
          </div>
          <span className="text-xs text-slate-400 font-semibold bg-white/5 border border-white/5 px-3.5 py-1.5 rounded-full">
            Question {currentIndex + 1} of {interview.questions.length}
          </span>
        </div>

        {/* Core Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Audio Visualizer & Question */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  <span>AI Prompt Question</span>
                </span>
                
                {/* Speak question trigger */}
                <button
                  onClick={() => speakQuestion(currentQuestion.question_text)}
                  disabled={isSpeaking}
                  className="p-1.8 bg-white/5 border border-white/5 hover:bg-white/10 rounded-lg text-indigo-400 hover:text-white transition-all disabled:opacity-50"
                  title="Re-speak Question"
                >
                  <Volume2 className={`w-4 h-4 ${isSpeaking ? "animate-bounce" : ""}`} />
                </button>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-100 leading-relaxed leading-normal">
                {currentQuestion.question_text}
              </h3>
            </div>

            {/* Audio Wave Drawing */}
            <div className="glass-panel p-6 rounded-3xl border border-white/5 flex flex-col items-center justify-center min-h-[180px] relative">
              <AudioVisualizer isRecording={isRecording} />
              
              {!showFeedback && (
                <div className="flex items-center space-x-4 mt-4">
                  {/* Record Control Toggle */}
                  {!isRecording ? (
                    <button
                      onClick={startRecording}
                      disabled={isSpeaking}
                      className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-semibold px-6 py-3 rounded-xl transition-all flex items-center space-x-2 text-xs"
                    >
                      <Mic className="w-4 h-4" />
                      <span>Start Speaking</span>
                    </button>
                  ) : (
                    <button
                      onClick={stopRecording}
                      className="bg-red-600 hover:bg-red-500 text-white font-semibold px-6 py-3 rounded-xl transition-all flex items-center space-x-2 text-xs"
                    >
                      <MicOff className="w-4 h-4" />
                      <span>Stop Listening</span>
                    </button>
                  )}

                  {/* Submit recording */}
                  <button
                    onClick={handleSubmitVoiceAnswer}
                    disabled={submitting || !spokenAnswer.trim()}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 text-slate-300 hover:text-white px-5 py-3 rounded-xl text-xs font-semibold transition-all"
                  >
                    {submitting ? "Analyzing Audio..." : "Submit Answer"}
                  </button>
                </div>
              )}
            </div>

            {/* Live Text Transcript */}
            {spokenAnswer && (
              <div className="glass-panel p-5 rounded-2xl border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-400">Live Answer Transcript</span>
                <p className="text-xs text-slate-300 font-light leading-relaxed mt-2 italic">{spokenAnswer}</p>
              </div>
            )}
          </div>

          {/* Feedback dashboard */}
          <div className="lg:col-span-1">
            {!showFeedback ? (
              <div className="glass-panel p-6 rounded-3xl border border-white/5 text-center py-16 text-slate-500 h-full flex flex-col items-center justify-center">
                <Award className="w-10 h-10 mb-3 text-slate-600" />
                <h4 className="text-xs font-bold text-slate-400">Audio Evaluation Panel</h4>
                <p className="text-[10px] font-light max-w-[200px] mt-1 leading-normal">Submit your speech recording to review grammar, delivery, and scoring metrics.</p>
              </div>
            ) : (
              <div className="glass-panel p-5 rounded-3xl border border-indigo-500/25 space-y-5 animate-fadeIn">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <span className="text-xs font-bold text-slate-200">Evaluation Index</span>
                  <span className="text-base font-black text-emerald-400">
                    Score: {currentQuestion.score}%
                  </span>
                </div>

                {currentQuestion.feedback && (
                  <div className="space-y-4 text-xs font-light leading-relaxed">
                    <div>
                      <span className="font-bold text-slate-300">Speech Grammatics:</span>
                      <p className="text-slate-400 mt-0.5">{currentQuestion.feedback.grammar}</p>
                    </div>

                    <div>
                      <span className="font-bold text-slate-300">Technical Veracity:</span>
                      <p className="text-slate-400 mt-0.5">{currentQuestion.feedback.technical_correctness}</p>
                    </div>

                    <div className="pt-2 border-t border-white/5">
                      <button
                        onClick={handleNextVoice}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-xl transition-colors flex items-center justify-center space-x-1"
                      >
                        <span>Next Question</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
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
