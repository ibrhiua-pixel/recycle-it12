import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Camera, ShoppingCart, ArrowLeftRight, BookOpen, Users, User, Bot, Trophy } from "lucide-react";
import { cn } from "../lib/utils";
import { useLanguage } from "../contexts/LanguageContext";
import { motion, AnimatePresence } from "motion/react";

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { t } = useLanguage();

  const navItems = [
    { icon: Home, label: t("home"), path: "/" },
    { icon: Camera, label: t("scanItem"), path: "/scan" },
    { icon: Trophy, label: t("challenges"), path: "/challenges" },
    { icon: ShoppingCart, label: t("marketplace"), path: "/market" },
    { icon: ArrowLeftRight, label: t("trade_tab"), path: "/trade" },
    { icon: BookOpen, label: t("learn"), path: "/learn" },
    { icon: Bot, label: t("chat_tab"), path: "/chat" },
    { icon: Users, label: t("connect_tab"), path: "/connect" },
    { icon: User, label: t("profile_tab"), path: "/profile" },
  ];

  return (
    <div className="min-h-screen bg-app text-app flex flex-col">
      <main className="flex-1 pb-32 overflow-y-auto relative">
        {children}
      </main>

      <div className="fixed bottom-6 left-0 right-0 flex justify-center px-4 z-50 pointer-events-none">
        <nav className="pointer-events-auto bg-card/90 backdrop-blur-xl border border-app/50 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.3)] p-1.5 flex items-center gap-1 w-full max-w-lg sm:w-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "relative flex items-center justify-center h-11 rounded-full transition-all duration-300 ease-in-out",
                  isActive 
                    ? "bg-emerald-500/15 text-emerald-500 px-4 flex-1 sm:flex-none sm:min-w-[100px]" 
                    : "text-neutral-500 hover:text-neutral-300 flex-1 sm:w-12"
                )}
              >
                <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} className="shrink-0" />
                <AnimatePresence initial={false}>
                  {isActive && (
                    <motion.span
                      initial={{ width: 0, opacity: 0, marginLeft: 0 }}
                      animate={{ width: "auto", opacity: 1, marginLeft: 8 }}
                      exit={{ width: 0, opacity: 0, marginLeft: 0 }}
                      className="text-[10px] font-bold uppercase tracking-tighter overflow-hidden whitespace-nowrap hidden sm:inline-block"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
