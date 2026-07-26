import React, { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { jsPDF } from "jspdf";
import { FileEdit, Download, Copy, Check, Loader, Sparkles } from "lucide-react";

interface ResumeOption {
  id: string;
  filename: string;
}

export const CoverLetter: React.FC = () => {
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  
  const [generating, setGenerating] = useState(false);
  const [letterContent, setLetterContent] = useState("");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const res = await api.get("/resume/my-resumes");
        setResumes(res.data);
        if (res.data.length > 0) {
          setSelectedResumeId(res.data[0].id);
        }
      } catch (err) {
        console.error("Failed to load user resumes", err);
      }
    };
    fetchResumes();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle || !companyName || !jobDesc) {
      alert("Please fill in all details.");
      return;
    }

    setGenerating(true);
    setLetterContent("");
    try {
      const res = await api.post("/resume/cover-letter", {
        resume_id: selectedResumeId || null,
        job_description: jobDesc,
        job_title: jobTitle,
        company_name: companyName
      });
      setLetterContent(res.data.letter_content);
    } catch (err) {
      console.error(err);
      alert("Failed to compile cover letter. Try again.");
    } finally {
      setGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (!letterContent) return;
    navigator.clipboard.writeText(letterContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadPdf = () => {
    if (!letterContent) return;
    setDownloading(true);
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(33, 41, 54); // Slate 800

      // Margins
      const margin = 20;
      const pageWidth = doc.internal.pageSize.getWidth();
      const wrapWidth = pageWidth - (margin * 2);

      // Split text into lines matching PDF page width
      const lines = doc.splitTextToSize(letterContent, wrapWidth);
      
      // Draw lines
      doc.text(lines, margin, 25);
      
      doc.save(`Cover_Letter_${companyName.replace(/\s+/g, "_")}.pdf`);
    } catch (err) {
      console.error(err);
      alert("PDF download failed.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">AI Cover Letter Generator</h1>
          <p className="text-slate-400 text-sm font-light mt-1">Generate customized, high-conversion cover letters by matching your resume with target job descriptions.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Setup Config Card */}
          <div className="lg:col-span-1">
            <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-5">
              <h3 className="text-sm font-bold text-slate-200 flex items-center">
                <FileEdit className="w-4 h-4 mr-2 text-indigo-400" />
                <span>Job Requirements</span>
              </h3>

              <form onSubmit={handleGenerate} className="space-y-4">
                {/* Select Resume */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Select Source Resume</label>
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 focus:outline-none transition-colors"
                  >
                    <option value="" className="bg-slate-900 text-slate-300">Generate without Resume (Generic)</option>
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id} className="bg-slate-900 text-slate-300">{r.filename}</option>
                    ))}
                  </select>
                </div>

                {/* Job Title */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Job Title</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Full Stack Developer"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none transition-colors"
                  />
                </div>

                {/* Company Name */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Company Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Google"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none transition-colors"
                  />
                </div>

                {/* Job Description */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Job Description</label>
                  <textarea 
                    rows={6}
                    required
                    placeholder="Paste the job posting description here..."
                    value={jobDesc}
                    onChange={(e) => setJobDesc(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none transition-colors resize-none font-light leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={generating}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-white text-xs font-semibold py-3 rounded-xl transition-all flex items-center justify-center space-x-1.5"
                >
                  {generating ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      <span>Writing Letter...</span>
                    </>
                  ) : (
                    <span>Generate Tailored Letter</span>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Letter Output Panel */}
          <div className="lg:col-span-2">
            {!letterContent ? (
              <div className="glass-panel p-10 rounded-3xl border border-white/5 text-center flex flex-col items-center justify-center h-full min-h-[350px]">
                <Sparkles className="w-12 h-12 text-slate-600 mb-4" />
                <h4 className="text-slate-300 font-bold mb-1">Tailored Copy Waiting</h4>
                <p className="text-slate-500 text-xs font-light max-w-sm">Provide job details on the left to activate the AI writer engine.</p>
              </div>
            ) : (
              <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/5 flex flex-col justify-between h-full space-y-6">
                <div className="flex justify-between items-center border-b border-white/5 pb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200">Customized Cover Letter</h3>
                    <p className="text-[10px] text-indigo-400 font-medium uppercase mt-0.5">{jobTitle} @ {companyName}</p>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={copyToClipboard}
                      className="p-2 rounded bg-white/5 border border-white/5 text-slate-400 hover:text-white transition-colors"
                      title="Copy text"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={downloadPdf}
                      disabled={downloading}
                      className="flex items-center bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 border border-indigo-500/25 text-xs font-semibold px-3.5 py-1.8 rounded-lg transition-colors"
                    >
                      <Download className="w-4 h-4 mr-1.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>

                {/* Letter Body Text */}
                <div className="flex-1 whitespace-pre-line text-xs sm:text-sm text-slate-300 leading-relaxed font-light font-sans max-h-[450px] overflow-y-auto pr-3">
                  {letterContent}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};
