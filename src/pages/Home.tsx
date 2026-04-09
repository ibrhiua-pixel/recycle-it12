import React, { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { 
  TrendingUp, TrendingDown, MapPin, Bell, Camera, Loader2, Leaf, Users, Zap, 
  ChevronRight, Info, Package, Recycle, Trash2, Award, ArrowRight,
  Play, Video, X as CloseIcon, Download 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { LineChart, Line, ResponsiveContainer, YAxis } from "recharts";
import { GoogleGenAI } from "@google/genai";
import { cn } from "../lib/utils";
import { useNavigate } from "react-router-dom";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface MarketItem {
  material: string;
  price: string;
  trend: "up" | "down" | "stable";
  percentage: string;
  chartData: { name: string; price: number }[];
}

interface HomeData {
  items: MarketItem[];
  location: string;
  impactStats: {
    co2Saved: string;
    waterSaved: string;
    energySaved: string;
  };
  tips: { title: string; description: string }[];
  insights: { title: string; fact: string; icon: any }[];
}

export default function Home() {
  const { profile } = useAuth();
  const { t, language } = useLanguage();
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [greetingKey, setGreetingKey] = useState("goodMorning");

  const CACHE_KEY = "recycling_market_data";
  const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreetingKey("goodMorning");
    else if (hour < 18) setGreetingKey("goodAfternoon");
    else setGreetingKey("goodEvening");

    // Check Cache First
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      try {
        const { data: cachedData, timestamp } = JSON.parse(cached);
        const age = Date.now() - timestamp;
        if (age < CACHE_DURATION) {
          console.log("Using cached market data (Age: " + Math.round(age / 1000 / 60) + " mins)");
          setData(cachedData);
          setLoading(false);
          return;
        }
      } catch (e) {
        console.error("Cache parse error", e);
      }
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          try {
            const response = await ai.models.generateContent({
              model: "gemini-3-flash-preview",
              contents: `Predict market trends for all major recyclable materials (Plastic, Paper, Glass, Metal, E-waste) in location (lat: ${latitude}, lng: ${longitude}). 
              Return JSON with: 
              1. items: array of 4 major recyclable items. For each:
                 - material: string (the item name, e.g. "PET Plastic", "Aluminum Can")
                 - price: current local resale/recycling price with currency symbol
                 - trend: "up", "down", or "stable"
                 - percentage: e.g. "+2.4%"
                 - chartData: array of 6 objects { name: string, price: number } representing last 6 months price trend.
              2. location: string (city/area name)
              3. impactStats: { co2Saved: string, waterSaved: string, energySaved: string } (estimated community impact)
              4. tips: array of 3 short recycling tips { title: string, description: string }.
              5. insights: array of 3 real-world recycling facts { title: string, fact: string }.`,
              config: { responseMimeType: "application/json" }
            });
            
            const result = JSON.parse(response.text);
            setData(result);
            
            // Save to Cache
            localStorage.setItem(CACHE_KEY, JSON.stringify({
              data: result,
              timestamp: Date.now()
            }));

          } catch (err: any) {
            console.error("Home data error:", err);
            if (err.message?.includes("quota") || err.message?.includes("429")) {
              setError("API Quota exceeded. Please try again later.");
            } else {
              setError("Failed to load market data.");
            }
          } finally {
            setLoading(false);
          }
        },
        () => {
          setLoading(false);
        }
      );
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="text-emerald-500 animate-spin" size={40} />
          <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest animate-pulse">Analyzing Market...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-app p-6 text-center gap-4">
        <div className="w-16 h-16 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-500">
          <Info size={32} />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-app">Oops!</h2>
          <p className="text-neutral-500 text-sm">{error}</p>
        </div>
        <button 
          onClick={() => window.location.reload()}
          className="px-6 py-2 bg-emerald-500 text-neutral-950 rounded-xl font-bold text-xs uppercase tracking-widest"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app text-app pb-24">
      {/* Immersive Hero */}
      <section className="relative h-[35vh] sm:h-[45vh] flex flex-col justify-end p-6 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-t from-app via-app/40 to-transparent z-10" />
          <img 
            src="https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&q=80&w=2000" 
            alt="Recycling"
            className="w-full h-full object-cover scale-110 blur-[2px]"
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
              <MapPin size={12} />
              <span>{data?.location || "Global Market"}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-none">
              {t(greetingKey)},<br />
              <span className="text-emerald-500">{profile?.name?.split(' ')[0] || "Recycler"}</span>
            </h1>
          </motion.div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button 
              onClick={() => navigate("/scan")}
              className="flex-1 bg-emerald-500 text-neutral-950 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-transform"
            >
              <Camera size={20} />
              {t("scanNow")}
            </button>
            <button className="hidden sm:flex p-4 bg-card-hover backdrop-blur-md rounded-2xl border border-app text-app">
              <Bell size={20} />
            </button>
          </div>
        </div>
      </section>

      <div className="p-6 space-y-10">
        {/* Categories */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] ml-1">{t("categories")}</h2>
          <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
            {[
              { name: "Plastic", icon: Trash2, color: "text-blue-500", bg: "bg-blue-500/10" },
              { name: "Metal", icon: Package, color: "text-amber-500", bg: "bg-amber-500/10" },
              { name: "Paper", icon: Info, color: "text-emerald-500", bg: "bg-emerald-500/10" },
              { name: "E-Waste", icon: Zap, color: "text-purple-500", bg: "bg-purple-500/10" },
            ].map((cat) => (
              <button key={cat.name} className="flex flex-col items-center gap-2 shrink-0">
                <div className={cn("w-16 h-16 rounded-3xl flex items-center justify-center border border-app", cat.bg, cat.color)}>
                  <cat.icon size={24} />
                </div>
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{cat.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Market Trends */}
        <section className="space-y-4">
          <div className="flex justify-between items-end px-1">
            <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em]">{t("marketTrends")}</h2>
            <button onClick={() => navigate("/trends")} className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-1">
              {t("viewAll")} <ChevronRight size={12} className={cn(language === "ar" ? "rotate-180" : "")} />
            </button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data?.items.map((item, idx) => (
              <motion.div
                key={item.material}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-card p-5 rounded-[32px] border border-app space-y-4"
              >
                <div className="flex justify-between items-start">
                  <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest leading-tight">{item.material}</p>
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "text-[10px] font-bold flex items-center gap-0.5",
                      item.trend === "up" ? "text-emerald-400" : "text-rose-400"
                    )}>
                      {item.percentage}
                    </div>
                  </div>
                </div>
                
                <p className="text-2xl font-bold text-app leading-none">{item.price}</p>
                
                <div className="h-10 w-full opacity-50">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={item.chartData}>
                      <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                      <Line 
                        type="monotone" 
                        dataKey="price" 
                        stroke={item.trend === "up" ? "#10b981" : "#f43f5e"} 
                        strokeWidth={2} 
                        dot={false} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Impact Bento */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] ml-1">{t("yourImpact")}</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-[32px] space-y-4">
              <Leaf className="text-emerald-500" size={24} />
              <div>
                <p className="text-2xl font-bold text-app">{data?.impactStats.co2Saved || "1.2t"}</p>
                <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">CO2 Saved</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-[24px] flex items-center gap-3">
                <Zap className="text-blue-500" size={20} />
                <div>
                  <p className="text-sm font-bold text-app">{data?.impactStats.energySaved || "450kWh"}</p>
                  <p className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">Energy</p>
                </div>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/20 p-4 rounded-[24px] flex items-center gap-3">
                <Award className="text-purple-500" size={20} />
                <div>
                  <p className="text-sm font-bold text-app">Level 12</p>
                  <p className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">Recycler</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] ml-1">How it Works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { step: "01", title: "Scan & Identify", desc: "Use our AI scanner to identify materials and get instant recycling guidance." },
              { step: "02", title: "Check Market", desc: "View real-time market prices for your recyclables in your local area." },
              { step: "03", title: "Trade or Sell", desc: "Connect with local recyclers or factories to exchange materials for value." },
            ].map((item) => (
              <div key={item.step} className="bg-card p-6 rounded-[32px] border border-app space-y-2">
                <span className="text-2xl font-bold text-emerald-500/20">{item.step}</span>
                <h4 className="text-sm font-bold text-app">{item.title}</h4>
                <p className="text-xs text-neutral-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sustainability Insights */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] ml-1">Sustainability Insights</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data?.insights?.map((insight, idx) => (
              <div key={idx} className="bg-card p-6 rounded-[32px] border border-app flex gap-4 items-start">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 shrink-0">
                  <Info size={24} />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-app">{insight.title}</h4>
                  <p className="text-xs text-neutral-500 leading-relaxed">{insight.fact}</p>
                </div>
              </div>
            )) || (
              <>
                <div className="bg-card p-6 rounded-[32px] border border-app flex gap-4 items-start">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 shrink-0">
                    <Leaf size={24} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-app">Aluminum Efficiency</h4>
                    <p className="text-xs text-neutral-500 leading-relaxed">Recycling aluminum saves 95% of the energy needed to make new aluminum from raw ore.</p>
                  </div>
                </div>
                <div className="bg-card p-6 rounded-[32px] border border-app flex gap-4 items-start">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 shrink-0">
                    <Recycle size={24} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-app">Plastic Lifecycle</h4>
                    <p className="text-xs text-neutral-500 leading-relaxed">Most plastics can be recycled into new products, reducing the need for virgin petroleum extraction.</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Tips Carousel */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] ml-1">{t("proTips")}</h2>
          <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
            {data?.tips.map((tip, idx) => (
              <div key={idx} className="bg-card p-6 rounded-[32px] border border-app w-[280px] shrink-0 space-y-4">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500">
                  <Recycle size={20} />
                </div>
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-app">{tip.title}</h4>
                  <p className="text-xs text-neutral-500 leading-relaxed">{tip.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
