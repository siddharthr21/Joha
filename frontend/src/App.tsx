import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

// Pages
import { LandingPage } from "./pages/LandingPage";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Dashboard } from "./pages/Dashboard";
import { ResumeUpload } from "./pages/ResumeUpload";
import { AtsAnalysis } from "./pages/AtsAnalysis";
import { CoverLetter } from "./pages/CoverLetter";
import { InterviewSetup } from "./pages/InterviewSetup";
import { MockInterview } from "./pages/MockInterview";
import { VoiceInterview } from "./pages/VoiceInterview";
import { CodingWorkspace } from "./pages/CodingWorkspace";
import { WeaknessAnalysis } from "./pages/WeaknessAnalysis";
import { LearningRoadmap } from "./pages/LearningRoadmap";
import { CareerAdvisor } from "./pages/CareerAdvisor";
import { Leaderboard } from "./pages/Leaderboard";
import { Loader } from "lucide-react";

// Protected Route Wrapper Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030014] text-slate-400 flex flex-col items-center justify-center space-y-3">
        <Loader className="w-8 h-8 animate-spin text-indigo-500" />
        <p className="text-sm font-light">Verifying credentials session...</p>
      </div>
    );
  }

  return token ? <>{children}</> : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Workspace Cockpit */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/resume" element={<ProtectedRoute><ResumeUpload /></ProtectedRoute>} />
          <Route path="/ats" element={<ProtectedRoute><AtsAnalysis /></ProtectedRoute>} />
          <Route path="/cover-letter" element={<ProtectedRoute><CoverLetter /></ProtectedRoute>} />
          <Route path="/interview" element={<ProtectedRoute><InterviewSetup /></ProtectedRoute>} />
          <Route path="/interview/session" element={<ProtectedRoute><MockInterview /></ProtectedRoute>} />
          <Route path="/interview/voice" element={<ProtectedRoute><VoiceInterview /></ProtectedRoute>} />
          <Route path="/coding" element={<ProtectedRoute><CodingWorkspace /></ProtectedRoute>} />
          <Route path="/weaknesses" element={<ProtectedRoute><WeaknessAnalysis /></ProtectedRoute>} />
          <Route path="/roadmap" element={<ProtectedRoute><LearningRoadmap /></ProtectedRoute>} />
          <Route path="/career" element={<ProtectedRoute><CareerAdvisor /></ProtectedRoute>} />
          <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
