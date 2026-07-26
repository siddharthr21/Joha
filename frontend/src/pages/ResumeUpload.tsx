import React, { useState, useEffect } from "react";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { Upload, FileText, CheckCircle, ChevronRight, Loader, Award, Briefcase, Code, GraduationCap, Globe } from "lucide-react";

interface ExperienceItem {
  job_title: string;
  company: string;
  duration: string;
  description: string;
}

interface ProjectItem {
  title: string;
  description: string;
  skills: string[];
}

interface EducationItem {
  degree: string;
  institution: string;
  year: string;
}

interface ParsedResume {
  id: string;
  filename: string;
  parsed_data: {
    skills?: string[];
    experience?: ExperienceItem[];
    projects?: ProjectItem[];
    education?: EducationItem[];
    certifications?: string[];
    languages?: string[];
    achievements?: string[];
  };
  ats_score: number;
}

export const ResumeUpload: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resumeData, setResumeData] = useState<ParsedResume | null>(null);
  const [activeTab, setActiveTab] = useState<"skills" | "experience" | "projects" | "education">("skills");

  // Fetch latest uploaded resume on mount
  useEffect(() => {
    const fetchLatestResume = async () => {
      try {
        const res = await api.get("/resume/my-resumes");
        if (res.data && res.data.length > 0) {
          setResumeData(res.data[0]); // Load their latest parsed resume
        }
      } catch (err) {
        console.error("Failed to load existing resume", err);
      }
    };
    fetchLatestResume();
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError(null);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      validateFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (e.target.files && e.target.files[0]) {
      validateFile(e.target.files[0]);
    }
  };

  const validateFile = (selectedFile: File) => {
    const ext = selectedFile.name.split(".").pop()?.toLowerCase();
    if (ext !== "pdf" && ext !== "docx" && ext !== "doc") {
      setError("Invalid file format. Please upload PDF or DOCX only.");
      setFile(null);
      return;
    }
    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setSuccess(false);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await api.post("/resume/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setResumeData(res.data);
      setSuccess(true);
      setFile(null);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || "Upload parsing failed. Ensure file is not password-protected.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Resume Extraction Portal</h1>
          <p className="text-slate-400 text-sm font-light mt-1">Upload your resume to extract skills, populate settings, and unlock ATS review scoring.</p>
        </div>

        {/* Upload Container */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-5">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">File Selector</h3>
              
              {/* Drag/Drop zone */}
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className="border-2 border-dashed border-white/10 hover:border-indigo-500/30 rounded-2xl p-6 text-center cursor-pointer transition-colors relative group"
              >
                <input 
                  type="file" 
                  accept=".pdf,.docx,.doc" 
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Upload className="w-8 h-8 text-slate-400 group-hover:text-indigo-400 mx-auto mb-3 transition-colors" />
                <p className="text-xs font-semibold text-slate-300">Drag & drop your resume here</p>
                <p className="text-[10px] text-slate-500 mt-1">Supports PDF, DOCX (Max 10MB)</p>
              </div>

              {file && (
                <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-xl border border-white/5 text-xs">
                  <FileText className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                  <span className="truncate flex-1 text-slate-200">{file.name}</span>
                </div>
              )}

              {error && (
                <p className="text-xs text-red-400 font-medium">{error}</p>
              )}

              {success && (
                <div className="flex items-center text-xs text-emerald-400 font-medium">
                  <CheckCircle className="w-4 h-4 mr-1.5" />
                  <span>Resume parsed and saved successfully.</span>
                </div>
              )}

              <button
                onClick={handleUpload}
                disabled={!file || loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-white text-sm font-semibold py-3 rounded-xl shadow-lg transition-colors flex items-center justify-center space-x-1.5"
              >
                {loading ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Extracting Text...</span>
                  </>
                ) : (
                  <span>Upload & Analyze</span>
                )}
              </button>
            </div>
          </div>

          {/* Results Viewer */}
          <div className="lg:col-span-2">
            {!resumeData ? (
              <div className="glass-panel p-10 rounded-3xl border border-white/5 text-center flex flex-col items-center justify-center h-full min-h-[300px]">
                <FileText className="w-12 h-12 text-slate-600 mb-4" />
                <h4 className="text-slate-300 font-bold mb-1">No Resume Uploaded</h4>
                <p className="text-slate-500 text-xs font-light max-w-sm">Please select a file on the left and run analysis to populate your parsed profile views.</p>
              </div>
            ) : (
              <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/5 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-4.5 gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200 truncate">{resumeData.filename}</h3>
                    <p className="text-xs text-slate-400 font-light mt-0.5">Parsed Profile View</p>
                  </div>
                  <div className="flex items-center bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-4 py-1.5 rounded-full text-xs font-bold">
                    <span>ATS Benchmark: {resumeData.ats_score}%</span>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-white/5 text-sm gap-2">
                  {(["skills", "experience", "projects", "education"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`
                        pb-3 px-3 capitalize font-medium transition-colors border-b-2
                        ${activeTab === tab 
                          ? "text-indigo-400 border-indigo-400" 
                          : "text-slate-400 border-transparent hover:text-white"}
                      `}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Tab content panel */}
                <div className="min-h-[250px] py-2">
                  {/* Skills Tab */}
                  {activeTab === "skills" && (
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
                        <Award className="w-4 h-4 text-indigo-400" />
                        <span>EXTRACTED CAPABILITIES</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {resumeData.parsed_data.skills && resumeData.parsed_data.skills.length > 0 ? (
                          resumeData.parsed_data.skills.map((skill, index) => (
                            <span key={index} className="bg-white/5 border border-white/5 hover:border-indigo-500/30 px-3.5 py-1.5 rounded-xl text-xs text-slate-200 transition-colors">
                              {skill}
                            </span>
                          ))
                        ) : (
                          <p className="text-xs text-slate-500 italic">No skills fields extracted from text.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Experience Tab */}
                  {activeTab === "experience" && (
                    <div className="space-y-6">
                      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400 mb-2">
                        <Briefcase className="w-4 h-4 text-pink-400" />
                        <span>WORK HISTORY RECORDS</span>
                      </div>
                      {resumeData.parsed_data.experience && resumeData.parsed_data.experience.length > 0 ? (
                        <div className="space-y-5">
                          {resumeData.parsed_data.experience.map((exp, index) => (
                            <div key={index} className="relative pl-6 border-l-2 border-indigo-500/20 py-1 space-y-1">
                              <div className="absolute left-[-5px] top-2 w-2 h-2 rounded-full bg-indigo-500"></div>
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                                <h4 className="text-sm font-bold text-slate-200">{exp.job_title}</h4>
                                <span className="text-[10px] bg-white/5 text-slate-400 px-2 py-0.5 rounded-md border border-white/5">{exp.duration}</span>
                              </div>
                              <p className="text-xs text-indigo-400 font-medium">{exp.company}</p>
                              <p className="text-xs text-slate-400 font-light leading-relaxed mt-2">{exp.description}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">No work history items parsed.</p>
                      )}
                    </div>
                  )}

                  {/* Projects Tab */}
                  {activeTab === "projects" && (
                    <div className="space-y-6">
                      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400 mb-2">
                        <Code className="w-4 h-4 text-emerald-400" />
                        <span>PROJECT PORTFOLIO</span>
                      </div>
                      {resumeData.parsed_data.projects && resumeData.parsed_data.projects.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {resumeData.parsed_data.projects.map((proj, index) => (
                            <div key={index} className="p-4 bg-white/5 border border-white/5 hover:border-emerald-500/20 rounded-xl space-y-2.5 transition-colors">
                              <h4 className="text-sm font-bold text-slate-200">{proj.title}</h4>
                              <p className="text-xs text-slate-400 font-light leading-relaxed">{proj.description}</p>
                              {proj.skills && proj.skills.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {proj.skills.map((ps, idx) => (
                                    <span key={idx} className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/10 text-[9px] font-semibold px-2 py-0.5 rounded">
                                      {ps}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">No projects metadata resolved.</p>
                      )}
                    </div>
                  )}

                  {/* Education Tab */}
                  {activeTab === "education" && (
                    <div className="space-y-6">
                      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400 mb-2">
                        <GraduationCap className="w-4 h-4 text-purple-400" />
                        <span>ACADEMIC CREDENTIALS</span>
                      </div>
                      {resumeData.parsed_data.education && resumeData.parsed_data.education.length > 0 ? (
                        <div className="space-y-4">
                          {resumeData.parsed_data.education.map((edu, index) => (
                            <div key={index} className="flex justify-between items-start border-b border-white/5 pb-3">
                              <div>
                                <h4 className="text-sm font-bold text-slate-200">{edu.degree}</h4>
                                <p className="text-xs text-purple-400 font-medium mt-0.5">{edu.institution}</p>
                              </div>
                              <span className="text-[10px] text-slate-400 bg-white/5 border border-white/5 px-2 py-0.5 rounded">{edu.year}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">No academic information extracted.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};
