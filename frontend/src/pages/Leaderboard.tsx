import React, { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Trophy, Award, Medal, Flame, Star, ShieldCheck, Zap, Loader } from "lucide-react";

interface LeaderboardUser {
  rank: number;
  full_name: string | null;
  email: string;
  score: number;
  interviews_completed: number;
}

interface Badge {
  badge_name: string;
  description: string;
  badge_icon: string;
  unlocked_at: string;
}

export const Leaderboard: React.FC = () => {
  const { user } = useAuth();
  const [board, setBoard] = useState<LeaderboardUser[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [boardRes, badgesRes] = await Promise.all([
          api.get("/analytics/leaderboard"),
          api.get("/analytics/badges")
        ]);
        setBoard(boardRes.data);
        setBadges(badgesRes.data);
      } catch (err) {
        console.error(err);
        setError("Failed to fetch gamified statistics.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Map icon strings to Lucide components dynamically
  const getBadgeIcon = (iconName: string) => {
    switch (iconName) {
      case "Award": return <Award className="w-6 h-6 text-indigo-400" />;
      case "ShieldCheck": return <ShieldCheck className="w-6 h-6 text-pink-400" />;
      case "Zap": return <Zap className="w-6 h-6 text-amber-400" />;
      case "Flame": return <Flame className="w-6 h-6 text-orange-400" />;
      default: return <Medal className="w-6 h-6 text-purple-400" />;
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
          <Loader className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm text-slate-400">Loading competition standings...</p>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 p-6 rounded-2xl">
          {error}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Leaderboard Standing</h1>
          <p className="text-slate-400 text-sm font-light mt-1">Review weekly rankings, check daily challenges, and display unlocked career milestones.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Leaderboard Rankings List */}
          <div className="lg:col-span-7 glass-panel p-6 rounded-3xl border border-white/5 space-y-5">
            <h3 className="text-base font-bold text-slate-200 flex items-center">
              <Trophy className="w-4 h-4 mr-2 text-indigo-400" />
              <span>Rankings Standings</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 text-xs font-semibold uppercase">
                    <th className="pb-3 pl-2">Rank</th>
                    <th className="pb-3">Candidate</th>
                    <th className="pb-3 text-center">Simulations Run</th>
                    <th className="pb-3 pr-2 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs font-light text-slate-300">
                  {board.map((item) => {
                    const isSelf = user?.email === item.email;
                    return (
                      <tr 
                        key={item.email} 
                        className={`
                          transition-colors
                          ${isSelf ? "bg-indigo-500/5 text-slate-100 font-medium" : "hover:bg-white/5"}
                        `}
                      >
                        <td className="py-3.5 pl-2 font-bold flex items-center">
                          {item.rank === 1 ? (
                            <Medal className="w-4 h-4 text-amber-400 mr-1" />
                          ) : item.rank === 2 ? (
                            <Medal className="w-4 h-4 text-slate-300 mr-1" />
                          ) : item.rank === 3 ? (
                            <Medal className="w-4 h-4 text-amber-600 mr-1" />
                          ) : null}
                          <span>{item.rank}</span>
                        </td>
                        <td className="py-3.5">
                          <div>
                            <p className="font-semibold">{item.full_name || "PrepAI Candidate"}</p>
                            <p className="text-[10px] text-slate-500">{item.email}</p>
                          </div>
                        </td>
                        <td className="py-3.5 text-center">{item.interviews_completed}</td>
                        <td className="py-3.5 pr-2 text-right font-bold text-indigo-400">{item.score}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Badges and Milestones List */}
          <div className="lg:col-span-5 glass-panel p-6 rounded-3xl border border-white/5 space-y-6">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-200 flex items-center">
                <Star className="w-4 h-4 mr-2 text-pink-400" />
                <span>Unlocked Achievements</span>
              </h3>
              
              {badges.length === 0 ? (
                <div className="text-center py-10 text-slate-500 space-y-2">
                  <Medal className="w-10 h-10 mx-auto text-slate-600" />
                  <p className="text-xs">No badges unlocked yet.</p>
                  <p className="text-[10px] font-light max-w-[200px] mx-auto leading-normal">Score 90%+ or complete multiple simulations to unlock medals.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 max-h-[350px] overflow-y-auto pr-1">
                  {badges.map((badge, index) => (
                    <div 
                      key={index} 
                      className="p-3.5 bg-white/5 border border-white/5 rounded-2xl flex items-center space-x-4 hover:border-indigo-500/10 transition-colors cursor-default"
                    >
                      <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center flex-shrink-0">
                        {getBadgeIcon(badge.badge_icon)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-slate-200">{badge.badge_name}</h4>
                        <p className="text-[10px] text-slate-400 font-light mt-0.5 leading-normal">{badge.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
};
