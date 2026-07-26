import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, HelpCircle, Code, ShieldCheck, Flame, Compass, Activity, FileText } from "lucide-react";
import { motion } from "framer-motion";

export const LandingPage: React.FC = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1, 
      transition: { staggerChildren: 0.15 } 
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } }
  };

  const features = [
    { name: "ATS Optimizer", desc: "Scan and grade resumes, highlight missing keywords, and automatically rewrite weak bullet points.", icon: FileText, color: "text-indigo-400 border-indigo-500/20 bg-indigo-500/5" },
    { name: "AI Mock Interviews", desc: "Interactive roleplay tailoring questions based on your target company, role, difficulty, and resume.", icon: HelpCircle, color: "text-pink-400 border-pink-500/20 bg-pink-500/5" },
    { name: "Voice Interview Simulator", desc: "Natural voice conversations where the AI speaks and parses candidate mic answers in real-time.", icon: Flame, color: "text-orange-400 border-orange-500/20 bg-orange-500/5" },
    { name: "Integrated Coding Sandbox", desc: "Solve technical questions directly in a Monaco Code Editor with sandboxed compilers and logic audits.", icon: Code, color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/5" },
    { name: "Weakness Analysis Diagnostics", desc: "Visualize key capabilities using radar charts and dive into targeted feedback reviews.", icon: Activity, color: "text-purple-400 border-purple-500/20 bg-purple-500/5" },
    { name: "Personalized Roadmap Planner", desc: "Recieve granular daily, weekly, and monthly milestones derived directly from simulation scores.", icon: Compass, color: "text-blue-400 border-blue-500/20 bg-blue-500/5" }
  ];

  return (
    <div className="min-h-screen bg-[#030014] text-slate-100 overflow-hidden relative font-sans">
      {/* Background glowing effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-pink-900/10 blur-[120px] pointer-events-none"></div>

      {/* Floating Header */}
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between relative z-10">
        <div className="flex items-center space-x-2">
          <span className="text-2xl font-black tracking-tight text-gradient">PrepAI</span>
        </div>
        <div className="flex items-center space-x-4">
          <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Sign In</Link>
          <Link to="/register" className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-4.5 py-2.5 rounded-xl shadow-lg shadow-indigo-600/30 transition-all">Get Started</Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-6xl mx-auto px-6 pt-16 pb-24 relative z-10 flex flex-col items-center justify-center text-center">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6 max-w-3xl"
        >
          {/* Badge */}
          <motion.div variants={itemVariants} className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-semibold text-indigo-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>SaaS Grade Interview Accelerator</span>
          </motion.div>

          {/* Heading */}
          <motion.h1 variants={itemVariants} className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
            Crack FAANG & Startup Interviews with <span className="text-gradient">PrepAI</span>
          </motion.h1>

          {/* Description */}
          <motion.p variants={itemVariants} className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto font-light leading-relaxed">
            The next-generation, AI-powered preparation portal. Upload resumes, benchmark ATS metrics, draft cover letters, and master live coding, text, and voice simulation interviews.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div variants={itemVariants} className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="w-full sm:w-auto flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-8 py-3.5 rounded-2xl shadow-xl shadow-indigo-600/30 transition-all hover:scale-[1.02]">
              <span>Start Free Simulation</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
            <a href="#features" className="w-full sm:w-auto flex items-center justify-center bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white font-semibold px-8 py-3.5 rounded-2xl transition-all">
              Explore Capabilities
            </a>
          </motion.div>
        </motion.div>

        {/* Dynamic Card Grid (Features) */}
        <section id="features" className="pt-32 w-full">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Engineered to Guarantee Offers</h2>
            <p className="text-slate-400 font-light max-w-xl mx-auto">Master every dimension of standard tech recruitment in a single unified cockpit.</p>
          </div>

          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <motion.div 
                  key={feat.name}
                  variants={itemVariants}
                  className="glass-panel p-6 rounded-2xl text-left border border-white/5 hover:border-indigo-500/20 hover:bg-white/5 transition-all duration-300 group cursor-default"
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center border mb-5 ${feat.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-200 mb-2 group-hover:text-indigo-300 transition-colors">{feat.name}</h3>
                  <p className="text-slate-400 font-light text-sm leading-relaxed">{feat.desc}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </section>
      </main>

      {/* Simple Footer */}
      <footer className="border-t border-white/5 bg-black/40 py-8 text-center text-xs text-slate-500 mt-20 relative z-10">
        <p>© 2026 PrepAI Portal. Developed by Antigravity AI Architect. All rights reserved.</p>
      </footer>
    </div>
  );
};
