import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Trophy, Star, Target, Users, Zap, Award, 
  ChevronRight, CheckCircle2, Flame, Gift,
  TrendingUp, Leaf, Info, Loader2
} from "lucide-react";
import { cn } from "../lib/utils";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../firebase";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";

interface Challenge {
  id: string;
  title: string;
  description: string;
  points: number;
  progress: number;
  total: number;
  category: "daily" | "weekly" | "special";
  icon: any;
  color: string;
}

export default function Challenges() {
  const { t } = useLanguage();
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<"active" | "completed" | "leaderboard">("active");
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  useEffect(() => {
    if (activeTab === "leaderboard") {
      setLoadingLeaderboard(true);
      const q = query(collection(db, "users"), orderBy("points", "desc"), limit(10));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const users = snapshot.docs.map((doc, index) => ({
          name: doc.data().name,
          points: doc.data().points || 0,
          rank: index + 1,
          avatar: doc.data().photoURL || `https://picsum.photos/seed/${doc.id}/100/100`
        }));
        setLeaderboard(users);
        setLoadingLeaderboard(false);
      });
      return () => unsubscribe();
    }
  }, [activeTab]);

  const currentPoints = profile?.points || 0;
  const level = Math.floor(currentPoints / 1000) + 1;
  const xpInLevel = currentPoints % 1000;
  const xpNeeded = 1000;
  const progressPercent = (xpInLevel / xpNeeded) * 100;

  const challenges: Challenge[] = [
    {
      id: "1",
      title: "Quiz Master",
      description: "Complete quizzes to earn points.",
      points: 50,
      progress: Math.min(Math.floor(currentPoints / 50), 10),
      total: 10,
      category: "weekly",
      icon: Zap,
      color: "text-blue-500 bg-blue-500/10 border-blue-500/20"
    },
    {
      id: "2",
      title: "Eco Explorer",
      description: "Reach 500 total points.",
      points: 200,
      progress: Math.min(currentPoints, 500),
      total: 500,
      category: "special",
      icon: Target,
      color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
    },
    {
      id: "3",
      title: "Recycling Pro",
      description: "Reach 1000 total points.",
      points: 500,
      progress: Math.min(currentPoints, 1000),
      total: 1000,
      category: "special",
      icon: Award,
      color: "text-purple-500 bg-purple-500/10 border-purple-500/20"
    }
  ];

  return (
    <div className="min-h-screen bg-app pb-24">
      {/* Header Section */}
      <section className="relative h-[30vh] flex flex-col justify-end p-6 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-t from-app via-app/60 to-transparent z-10" />
          <img 
            src="https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&q=80&w=2000" 
            alt="Challenges"
            className="w-full h-full object-cover scale-110 blur-[1px]"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="relative z-20 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-1"
          >
            <div className="flex items-center gap-2 text-emerald-500 text-[10px] font-bold uppercase tracking-[0.2em]">
              <Trophy size={12} />
              <span>Eco-Challenges</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Level Up Your <span className="text-emerald-500">Impact</span>
            </h1>
          </motion.div>

          <div className="flex items-center gap-4 bg-card/50 backdrop-blur-md p-4 rounded-2xl border border-app">
            <div className="flex-1 space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                <span>Level {level} Recycler</span>
                <span>{xpInLevel} / {xpNeeded} XP</span>
              </div>
              <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  className="h-full bg-emerald-500"
                />
              </div>
            </div>
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-neutral-950 font-bold">
              {level}
            </div>
          </div>
        </div>
      </section>

      <div className="p-6 space-y-8">
        {/* Navigation Tabs */}
        <div className="flex p-1 bg-card rounded-2xl border border-app">
          {[
            { id: "active", label: "Active", icon: Target },
            { id: "completed", label: "History", icon: CheckCircle2 },
            { id: "leaderboard", label: "Ranking", icon: Award },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                activeTab === tab.id ? "bg-emerald-500 text-neutral-950 shadow-lg" : "text-neutral-500 hover:text-neutral-300"
              )}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "active" && (
            <motion.div
              key="active"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em]">Current Tasks</h2>
                <div className="flex items-center gap-1 text-[10px] font-bold text-amber-500 uppercase tracking-widest">
                  <Flame size={12} />
                  <span>3 Day Streak</span>
                </div>
              </div>

              {challenges.filter(c => c.progress < c.total).map((challenge) => (
                <div key={challenge.id} className="bg-card p-5 rounded-[32px] border border-app space-y-4 group active:scale-[0.98] transition-all">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4">
                      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border", challenge.color)}>
                        <challenge.icon size={24} />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-bold text-app">{challenge.title}</h4>
                        <p className="text-xs text-neutral-500 leading-relaxed">{challenge.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-emerald-500 font-bold text-sm">+{challenge.points}</p>
                      <p className="text-[8px] text-neutral-500 uppercase font-bold">Points</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold text-neutral-500">
                      <span>Progress</span>
                      <span>{challenge.progress} / {challenge.total}</span>
                    </div>
                    <div className="h-2 bg-neutral-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(challenge.progress / challenge.total) * 100}%` }}
                        className={cn("h-full", challenge.color.split(' ')[0])}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === "completed" && (
            <motion.div
              key="completed"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] px-1">Completed Challenges</h2>
              {challenges.filter(c => c.progress === c.total).map((challenge) => (
                <div key={challenge.id} className="bg-card/40 p-5 rounded-[32px] border border-app flex items-center justify-between opacity-70">
                  <div className="flex gap-4 items-center">
                    <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-app">{challenge.title}</h4>
                      <p className="text-[10px] text-neutral-500 uppercase tracking-widest">Earned {challenge.points} pts</p>
                    </div>
                  </div>
                  <Gift size={20} className="text-neutral-600" />
                </div>
              ))}
              {challenges.filter(c => c.progress === c.total).length === 0 && (
                <div className="py-12 flex flex-col items-center justify-center text-neutral-600 gap-3">
                  <Info size={32} />
                  <p className="text-sm">No completed challenges yet.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "leaderboard" && (
            <motion.div
              key="leaderboard"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em]">Global Leaderboard</h2>
                <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Live</span>
              </div>

              {loadingLeaderboard ? (
                <div className="flex flex-col items-center justify-center py-12 gap-4">
                  <Loader2 className="animate-spin text-emerald-500" size={32} />
                  <p className="text-xs text-neutral-500 uppercase font-bold tracking-widest">Loading Rankings...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {leaderboard.map((user) => (
                    <div 
                      key={user.rank} 
                      className={cn(
                        "flex items-center gap-4 p-4 rounded-[24px] border transition-all",
                        user.rank === 1 ? "bg-emerald-500/10 border-emerald-500/30" : "bg-card border-app"
                      )}
                    >
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs",
                        user.rank === 1 ? "bg-emerald-500 text-neutral-950" : "bg-neutral-800 text-neutral-400"
                      )}>
                        {user.rank}
                      </div>
                      <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover border border-app" referrerPolicy="no-referrer" />
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-app">{user.name}</h4>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-widest">{user.points.toLocaleString()} Points</p>
                      </div>
                      {user.rank === 1 && <TrendingUp size={16} className="text-emerald-500" />}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rewards Section */}
        <section className="space-y-4 pt-4">
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] ml-1">Available Rewards</h2>
          <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
            {[
              { title: "Eco-Badge", cost: 500, icon: Star, color: "text-amber-500" },
              { title: "Premium Theme", cost: 2000, icon: Zap, color: "text-blue-500" },
              { title: "Tree Planting", cost: 5000, icon: Leaf, color: "text-emerald-500" },
            ].map((reward) => (
              <div key={reward.title} className="bg-card p-6 rounded-[32px] border border-app w-[180px] shrink-0 space-y-4 text-center">
                <div className={cn("w-12 h-12 mx-auto rounded-2xl flex items-center justify-center bg-white/5", reward.color)}>
                  <reward.icon size={24} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-app">{reward.title}</h4>
                  <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">{reward.cost} pts</p>
                </div>
                <button className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors">
                  Redeem
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
