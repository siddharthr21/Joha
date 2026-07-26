import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  LayoutDashboard, FileText, CheckSquare, FileEdit, HelpCircle, 
  Code, Activity, Map, Compass, Trophy, LogOut, Menu, X, Flame, Sun, Moon
} from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    }
  };

  const menuItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Upload Resume", path: "/resume", icon: FileText },
    { name: "ATS Optimizer", path: "/ats", icon: CheckSquare },
    { name: "Cover Letter", path: "/cover-letter", icon: FileEdit },
    { name: "Mock Interviews", path: "/interview", icon: HelpCircle },
    { name: "Coding Arena", path: "/coding", icon: Code },
    { name: "Weakness Analysis", path: "/weaknesses", icon: Activity },
    { name: "Learning Roadmap", path: "/roadmap", icon: Map },
    { name: "Career Advisor", path: "/career", icon: Compass },
    { name: "Leaderboard", path: "/leaderboard", icon: Trophy },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row transition-colors duration-300 dark:bg-[#030014] dark:text-slate-100">
      {/* Top Mobile Bar */}
      <header className="md:hidden glass-panel flex items-center justify-between px-6 py-4 sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <span className="text-2xl font-bold font-sans text-gradient">PrepAI</span>
        </div>
        <div className="flex items-center space-x-4">
          {/* Streak Counter */}
          {user && (
            <div className="flex items-center bg-orange-500/10 text-orange-500 dark:text-orange-400 px-3 py-1 rounded-full text-xs font-semibold border border-orange-500/20">
              <Flame className="w-4 h-4 mr-1 animate-pulse" />
              <span>{user.streak_count} Days</span>
            </div>
          )}
          <button onClick={() => setMobileOpen(!mobileOpen)} className="p-1 text-slate-600 dark:text-slate-300 focus:outline-none">
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 glass-panel flex flex-col justify-between py-6 px-4 transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen
        ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div>
          {/* Header Branding */}
          <div className="hidden md:flex items-center space-x-2 px-3 py-2 mb-8">
            <span className="text-2xl font-extrabold tracking-tight font-sans text-gradient">PrepAI</span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`
                    flex items-center space-x-3.5 px-5 py-3 rounded-xl text-sm font-medium transition-all duration-200
                    ${isActive 
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20 border-l-4 border-indigo-400" 
                      : "text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/5"}
                  `}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-500 dark:text-slate-400"}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Card & Settings */}
        <div className="mt-auto space-y-4 pt-6 border-t border-slate-200 dark:border-white/5">
          {/* Theme Toggle & Stats */}
          <div className="flex items-center justify-between px-3">
            {user && (
              <div className="hidden md:flex items-center bg-orange-500/10 text-orange-500 dark:text-orange-400 px-3 py-1 rounded-full text-xs font-semibold border border-orange-500/20">
                <Flame className="w-4 h-4 mr-1 animate-pulse" />
                <span>{user.streak_count} Day Streak</span>
              </div>
            )}
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white transition-colors"
              title="Toggle Dark/Light Mode"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* User Meta Card */}
          {user && (
            <div className="flex items-center space-x-3 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 dark:bg-white/5 dark:border-white/5">
              <img 
                src={user.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.email}`} 
                alt="Avatar" 
                className="w-10 h-10 rounded-full border border-indigo-500/30"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200">{user.full_name || "PrepAI Candidate"}</p>
                <p className="text-[10px] truncate text-slate-500 dark:text-slate-400">{user.email}</p>
              </div>
            </div>
          )}

          <button 
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-5 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 dark:hover:text-red-300 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Frame */}
      <main className="flex-1 overflow-y-auto px-6 py-8 md:px-10 h-screen relative z-10 md:pt-8 pt-4">
        {/* Background blobs for dark theme */}
        <div className="glowing-blob top-10 left-10 opacity-20 dark:opacity-100"></div>
        <div className="glowing-blob bottom-10 right-10 opacity-20 dark:opacity-100"></div>
        
        {/* Content Injector */}
        <div className="relative z-10 max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
