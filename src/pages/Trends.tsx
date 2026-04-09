import React, { useEffect, useState } from "react";
import { ArrowLeft, Search, TrendingUp, TrendingDown, Info, Loader2, ChevronRight, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip, CartesianGrid } from "recharts";
import { GoogleGenAI } from "@google/genai";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { cn } from "../lib/utils";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface TrendItem {
  id: string;
  material: string;
  category: string;
  currentPrice: string;
  trend: "up" | "down" | "stable";
  percentage: string;
  description: string;
  chartData: { name: string; price: number }[];
}

export default function Trends() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { isDarkMode } = useTheme();
  const [items, setItems] = useState<TrendItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<TrendItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const CACHE_KEY = "market_trends_data";
  const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  useEffect(() => {
    async function fetchTrends() {
      // Check Cache First
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        try {
          const { data, timestamp } = JSON.parse(cached);
          const age = Date.now() - timestamp;
          if (age < CACHE_DURATION) {
            console.log("Using cached market trends data");
            setItems(data);
            setLoading(false);
            return;
          }
        } catch (e) {
          console.error("Cache parse error:", e);
        }
      }

      try {
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: `Provide a comprehensive list of market trends for 12 different recyclable items across categories: Plastic, Metal, Paper, Glass, and E-waste.
          For each item, provide:
          - id: unique string
          - material: specific name (e.g., "Clear PET Bottles", "Aluminum Soda Cans", "Corrugated Cardboard", "Copper Wiring")
          - category: one of [Plastic, Metal, Paper, Glass, E-waste]
          - currentPrice: estimated local price per kg with currency symbol
          - trend: "up", "down", or "stable"
          - percentage: e.g., "+3.5%" or "-1.2%"
          - description: a short 1-sentence market insight
          - chartData: array of 8 objects { name: string, price: number } representing monthly price trend.
          Return as a JSON array.`,
          config: { responseMimeType: "application/json" }
        });

        const result = JSON.parse(response.text);
        setItems(result);

        // Save to Cache
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          data: result,
          timestamp: Date.now()
        }));
      } catch (err) {
        console.error("Trends fetch error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchTrends();
  }, []);

  useEffect(() => {
    if (selectedItem) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [selectedItem]);

  const filteredItems = items.filter(item => 
    item.material.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="text-emerald-500 animate-spin" size={40} />
          <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest animate-pulse">Loading Market Data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app text-app pb-12">
      {/* Header */}
      <header className="p-6 space-y-6 sticky top-0 bg-app/80 backdrop-blur-md z-30 border-b border-app">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-card-hover rounded-full transition-colors"
          >
            <ArrowLeft size={24} className={cn(language === "ar" ? "rotate-180" : "")} />
          </button>
          <h1 className="text-2xl font-bold tracking-tight">{t("marketTrendsTitle")}</h1>
        </div>

        <div className="bg-card rounded-2xl border border-app px-4 flex items-center gap-3">
          <Search size={18} className="text-neutral-500" />
          <input
            type="text"
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none focus:ring-0 text-sm py-4 w-full text-app"
          />
        </div>
      </header>

      {/* Grid */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map((item, idx) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => setSelectedItem(item)}
            className="bg-card p-5 rounded-[32px] border border-app space-y-4 cursor-pointer hover:border-emerald-500/30 transition-colors group"
          >
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">{item.category}</span>
                <h3 className="text-lg font-bold text-app group-hover:text-emerald-400 transition-colors">{item.material}</h3>
              </div>
              <div className={cn(
                "px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1",
                item.trend === "up" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
              )}>
                {item.trend === "up" ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {item.percentage}
              </div>
            </div>

            <div className="flex justify-between items-end">
              <div>
                <p className="text-2xl font-bold text-app">{item.currentPrice}</p>
                <p className="text-[10px] text-neutral-500 font-medium">{t("currentPrice")}</p>
              </div>
              <div className="h-12 w-24 opacity-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={item.chartData}>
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
            </div>
          </motion.div>
        ))}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] overflow-y-auto p-4 py-12 flex justify-center items-start"
            onClick={() => setSelectedItem(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-2xl bg-card rounded-[40px] border border-app relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-8 space-y-8">
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <span className="bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                      {selectedItem.category}
                    </span>
                    <h2 className="text-3xl font-bold text-app">{selectedItem.material}</h2>
                    <p className="text-neutral-400 text-sm leading-relaxed">{selectedItem.description}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedItem(null)}
                    className="p-2 bg-card-hover rounded-full text-neutral-400 hover:text-white transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-card-hover p-6 rounded-3xl border border-app">
                    <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-1">{t("currentPrice")}</p>
                    <p className="text-3xl font-bold text-emerald-500">{selectedItem.currentPrice}</p>
                  </div>
                  <div className="bg-card-hover p-6 rounded-3xl border border-app">
                    <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-1">6-Month Trend</p>
                    <div className={cn(
                      "text-3xl font-bold flex items-center gap-2",
                      selectedItem.trend === "up" ? "text-emerald-400" : "text-rose-400"
                    )}>
                      {selectedItem.trend === "up" ? <TrendingUp size={28} /> : <TrendingDown size={28} />}
                      {selectedItem.percentage}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                    <Info size={14} /> {t("priceHistory")}
                  </h4>
                  <div className="h-64 w-full bg-card-hover rounded-3xl p-4 border border-app">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedItem.chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                        <XAxis 
                          dataKey="name" 
                          stroke="#666" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                        />
                        <YAxis 
                          stroke="#666" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false}
                          tickFormatter={(value) => `$${value}`}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#171717', border: '1px solid #333', borderRadius: '12px' }}
                          itemStyle={{ color: '#10b981' }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="price" 
                          stroke="#10b981" 
                          strokeWidth={3} 
                          dot={{ fill: '#10b981', r: 4 }} 
                          activeDot={{ r: 6, strokeWidth: 0 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <button 
                  onClick={() => navigate("/market")}
                  className="w-full py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform"
                >
                  {t("findBuyers")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
