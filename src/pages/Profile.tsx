import React, { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Settings, LogOut, Package, History, Award, ChevronRight, Edit3, Info } from "lucide-react";
import { motion } from "motion/react";
import { auth, db } from "../firebase";
import { useNavigate } from "react-router-dom";
import { collection, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { cn } from "../lib/utils";

export default function Profile() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { isDarkMode } = useTheme();
  const [userListingsCount, setUserListingsCount] = useState(0);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, "listings"), where("authorUid", "==", user.uid));
      getDocs(q).then(snap => setUserListingsCount(snap.size));
    }
  }, [user]);

  const handleLogout = async () => {
    await auth.signOut();
    navigate("/login");
  };

  return (
    <div className="p-6 space-y-8 pb-24 bg-app min-h-screen text-app">
      {/* Profile Header */}
      <header className="flex flex-col items-center text-center space-y-4 pt-8">
        <div className="relative group">
          <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-emerald-500/20 p-1">
            <img 
              src={profile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.uid}`} 
              alt="Profile" 
              className="w-full h-full rounded-full object-cover bg-card-hover"
              referrerPolicy="no-referrer"
            />
          </div>
          <button 
            onClick={() => navigate("/settings")}
            className="absolute bottom-0 right-0 w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center text-neutral-950 border-4 border-app"
          >
            <Edit3 size={18} />
          </button>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-app">{profile?.name || "User Name"}</h1>
          <p className="text-neutral-500 text-sm font-medium uppercase tracking-widest mt-1">
            {profile?.role || "User"} • {profile?.email}
          </p>
        </div>
      </header>

      {/* Stats */}
      <section className="grid grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card p-4 rounded-3xl border border-app flex flex-col items-center text-center space-y-2"
        >
          <Package className="text-emerald-500" size={20} />
          <div className="space-y-0.5">
            <p className="text-lg font-bold text-app">{userListingsCount}</p>
            <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{t("listings")}</p>
          </div>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-card p-4 rounded-3xl border border-app flex flex-col items-center text-center space-y-2"
        >
          <Award className="text-amber-500" size={20} />
          <div className="space-y-0.5">
            <p className="text-lg font-bold text-app">Level 1</p>
            <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{t("rank")}</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-card p-4 rounded-3xl border border-app flex flex-col items-center text-center space-y-2"
        >
          <History className="text-blue-500" size={20} />
          <div className="space-y-0.5">
            <p className="text-lg font-bold text-app">Active</p>
            <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{t("status")}</p>
          </div>
        </motion.div>
      </section>

      {/* Auth Notice */}
      <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl flex gap-3 items-start">
        <Info className="text-emerald-500 shrink-0" size={18} />
        <p className="text-xs text-neutral-400 leading-relaxed">
          <span className="text-emerald-500 font-bold">Note:</span> {t("authNotice")}
        </p>
      </div>

      {/* Menu */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">{t("account")}</h3>
        <div className="bg-card rounded-3xl border border-app overflow-hidden">
          <button 
            onClick={() => navigate("/settings")}
            className="w-full p-5 flex items-center justify-between hover:bg-card-hover transition-colors border-b border-app"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-card-hover rounded-2xl flex items-center justify-center text-neutral-400">
                <Settings size={20} />
              </div>
              <span className="font-bold text-app">{t("settings")}</span>
            </div>
            <ChevronRight className={cn("text-neutral-600", language === "ar" ? "rotate-180" : "")} size={20} />
          </button>
          
          <button 
            onClick={handleLogout}
            className="w-full p-5 flex items-center justify-between hover:bg-card-hover transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-500">
                <LogOut size={20} />
              </div>
              <span className="font-bold text-rose-500">{t("logout")}</span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
