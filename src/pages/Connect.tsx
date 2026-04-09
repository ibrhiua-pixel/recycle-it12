import React, { useState, useEffect } from "react";
import { Users, Plus, MapPin, Phone, Globe, ChevronRight, X, Info, ArrowRight, Building2, GraduationCap, Loader2, Search, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { collection, query, orderBy, onSnapshot, addDoc, Timestamp, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { Matching, MatchingType } from "../types";
import { toast } from "sonner";
import { cn } from "../lib/utils";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const tabs: { id: MatchingType; label: string; icon: any }[] = [
  { id: "school_offer", label: "School Offers", icon: GraduationCap },
  { id: "factory_demand", label: "Factory Demand", icon: Building2 },
];

interface NearbyEntity {
  name: string;
  type: "school" | "factory";
  address: string;
  distance: string;
  phone?: string;
  website?: string;
}

export default function Connect() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<MatchingType>("school_offer");
  const [matches, setMatches] = useState<Matching[]>([]);
  const [nearbyEntities, setNearbyEntities] = useState<NearbyEntity[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [newMatch, setNewMatch] = useState({
    material: "",
    quantity: 0,
    address: "",
  });

  const CACHE_KEY = "nearby_partners_data";
  const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setLocation({ lat: latitude, lng: longitude });

          // Check Cache First
          const cached = localStorage.getItem(CACHE_KEY);
          if (cached) {
            try {
              const { data: cachedData, timestamp, lat: cLat, lng: cLng } = JSON.parse(cached);
              const age = Date.now() - timestamp;
              
              // Also check if location is roughly the same (within ~5km)
              const dist = Math.sqrt(Math.pow(latitude - cLat, 2) + Math.pow(longitude - cLng, 2));
              
              if (age < CACHE_DURATION && dist < 0.05) {
                console.log("Using cached partners data");
                setNearbyEntities(cachedData);
                setLoading(false);
              } else {
                fetchNearbyEntities(latitude, longitude);
              }
            } catch (e) {
              fetchNearbyEntities(latitude, longitude);
            }
          } else {
            fetchNearbyEntities(latitude, longitude);
          }
        },
        () => {
          setLoading(false);
          toast.error("Location access denied. Showing global requests.");
        }
      );
    } else {
      setLoading(false);
    }

    const q = query(collection(db, "matching"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Matching));
      setMatches(data);
    });
    return () => unsubscribe();
  }, []);

  const fetchNearbyEntities = async (lat: number, lng: number) => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Find real schools and recycling factories near coordinates (lat: ${lat}, lng: ${lng}). 
        Return JSON with an array "entities" containing:
        - name: string
        - type: "school" or "factory"
        - address: string
        - distance: estimated distance from coordinates
        - phone: string (optional)
        - website: string (optional)
        Limit to 5 real entities.`,
        config: { 
          responseMimeType: "application/json",
          tools: [{ googleSearch: {} }]
        }
      });
      
      const result = JSON.parse(response.text);
      setNearbyEntities(result.entities || []);

      // Save to Cache
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        data: result.entities || [],
        timestamp: Date.now(),
        lat,
        lng
      }));
    } catch (err: any) {
      console.error("Error fetching nearby entities:", err);
      if (err.message?.includes("quota") || err.message?.includes("429")) {
        setError("API Quota exceeded. Please try again later.");
      } else {
        setError("Failed to find nearby partners.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      await addDoc(collection(db, "matching"), {
        ...newMatch,
        type: activeTab,
        location: { 
          lat: location?.lat || 0, 
          lng: location?.lng || 0, 
          address: newMatch.address 
        },
        authorUid: profile.uid,
        authorName: profile.name,
        createdAt: Timestamp.now(),
      });
      setIsAdding(false);
      setNewMatch({ material: "", quantity: 0, address: "" });
      toast.success("Request posted successfully!");
    } catch (err) {
      toast.error("Failed to post request");
    }
  };

  const handleDeleteMatch = async (id: string) => {
    setIsDeleting(id);
    try {
      await deleteDoc(doc(db, "matching", id));
      toast.success("Request removed successfully");
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to remove request");
    } finally {
      setIsDeleting(null);
    }
  };

  const filteredMatches = matches.filter((m) => m.type === activeTab);
  const bestMatch = matches.length >= 2 ? matches[0] : null; // Simple logic for "Best Match"

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="text-emerald-500 animate-spin" size={40} />
          <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest animate-pulse">Finding Partners...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 pb-24">
      {/* Header */}
      <header className="space-y-2">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold tracking-tight">Connect</h1>
          <button
            onClick={() => setIsAdding(true)}
            className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center text-neutral-950 shadow-lg shadow-emerald-500/20"
          >
            <Plus size={24} />
          </button>
        </div>
        <p className="text-neutral-500 text-sm leading-relaxed">
          Bridging the gap between real educational institutions and industrial recycling facilities.
        </p>
      </header>

      {/* Tabs */}
      <div className="flex bg-neutral-900 p-1 rounded-2xl border border-neutral-800">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all duration-200",
                isActive ? "bg-emerald-500 text-neutral-950 shadow-md" : "text-neutral-500 hover:text-neutral-300"
              )}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Nearby Real Entities Section */}
      <section className="space-y-4">
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2 flex items-center gap-2">
          <Search size={14} /> Nearby Partners
        </h3>
        {error ? (
          <div className="bg-rose-500/10 border border-rose-500/20 p-6 rounded-3xl text-center space-y-2">
            <p className="text-xs text-rose-500 font-bold uppercase tracking-widest">Partner Search Unavailable</p>
            <p className="text-[10px] text-neutral-500">{error}</p>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {nearbyEntities.map((entity, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="min-w-[240px] bg-neutral-900 p-5 rounded-3xl border border-neutral-800 space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div className={cn(
                    "p-2 rounded-xl",
                    entity.type === "school" ? "bg-blue-500/10 text-blue-500" : "bg-amber-500/10 text-amber-500"
                  )}>
                    {entity.type === "school" ? <GraduationCap size={18} /> : <Building2 size={18} />}
                  </div>
                  <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{entity.distance}</span>
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm line-clamp-1">{entity.name}</h4>
                  <p className="text-[10px] text-neutral-500 line-clamp-1">{entity.address}</p>
                </div>
                <button 
                  onClick={() => {
                    if (entity.website) window.open(entity.website, "_blank");
                    else toast.info(`Contacting ${entity.name}...`);
                  }}
                  className="w-full py-2 bg-neutral-800 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest border border-white/5 hover:bg-neutral-700 transition-colors"
                >
                  {entity.website ? "Visit Website" : "Contact"}
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* AI Best Match Card (Dynamic) */}
      {bestMatch && (
        <motion.section
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-emerald-500 rounded-3xl p-6 text-neutral-950 space-y-4 shadow-xl shadow-emerald-500/10"
        >
          <div className="flex justify-between items-start">
            <div className="bg-neutral-950 text-emerald-500 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest">
              AI Best Match
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold opacity-60">High Compatibility</span>
              {profile?.uid === bestMatch.authorUid && (
                <button 
                  disabled={isDeleting === bestMatch.id}
                  onClick={() => handleDeleteMatch(bestMatch.id)}
                  className="p-1.5 bg-neutral-950/20 rounded-lg hover:bg-neutral-950/40 transition-colors disabled:opacity-50"
                >
                  {isDeleting === bestMatch.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                </button>
              )}
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold leading-tight">{bestMatch.material}</h3>
            <p className="text-sm font-medium opacity-80">
              {bestMatch.type === "school_offer" ? "School Offer" : "Factory Demand"}: {bestMatch.quantity}kg
            </p>
          </div>
          <div className="flex items-center gap-4 pt-2 border-t border-neutral-950/10">
            <div className="flex items-center gap-1 text-xs font-bold">
              <MapPin size={14} />
              <span>{bestMatch.location?.address || "Nearby"}</span>
            </div>
            <button className="flex-1 py-3 bg-neutral-950 text-emerald-500 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2">
              View Match <ArrowRight size={14} />
            </button>
          </div>
        </motion.section>
      )}

      {/* List */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">Available Requests</h3>
        {filteredMatches.length > 0 ? (
          filteredMatches.map((match, idx) => (
            <motion.div
              key={match.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-neutral-900 p-6 rounded-3xl border border-neutral-800 space-y-4"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h4 className="text-lg font-bold text-white">{match.material}</h4>
                  <div className="flex items-center gap-1 text-emerald-500 text-[10px] font-bold uppercase tracking-widest">
                    <MapPin size={10} />
                    <span>{match.location?.address || "Location provided"}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="text-right">
                    <p className="text-2xl font-light text-emerald-500">{match.quantity} kg</p>
                    <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Available</p>
                  </div>
                  {profile?.uid === match.authorUid && (
                    <button 
                      disabled={isDeleting === match.id}
                      onClick={() => handleDeleteMatch(match.id)}
                      className="p-2 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500/20 transition-colors disabled:opacity-50"
                    >
                      {isDeleting === match.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-white/5">
                <button className="flex-1 py-3 bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 border border-white/5">
                  <Phone size={14} /> Contact
                </button>
                <button className="flex-1 py-3 bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 border border-white/5">
                  <Globe size={14} /> Directions
                </button>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="py-20 flex flex-col items-center justify-center text-neutral-600 space-y-4">
            <Users size={48} strokeWidth={1} />
            <p className="text-sm font-medium">No active requests found.</p>
          </div>
        )}
      </div>

      {/* Add Match Modal */}
      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-end"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="w-full bg-neutral-900 rounded-t-[40px] p-8 space-y-8 border-t border-white/10"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">New {activeTab === "school_offer" ? "School Offer" : "Factory Demand"}</h2>
                <button onClick={() => setIsAdding(false)} className="p-2 text-neutral-500">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddMatch} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Item Type</label>
                  <input
                    type="text"
                    required
                    value={newMatch.material}
                    onChange={(e) => setNewMatch({ ...newMatch, material: e.target.value })}
                    placeholder="e.g. Old Laptops, Monitors"
                    className="w-full bg-neutral-800 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Quantity (kg)</label>
                  <input
                    type="number"
                    required
                    value={newMatch.quantity}
                    onChange={(e) => setNewMatch({ ...newMatch, quantity: Number(e.target.value) })}
                    className="w-full bg-neutral-800 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Location Address</label>
                  <input
                    type="text"
                    required
                    value={newMatch.address}
                    onChange={(e) => setNewMatch({ ...newMatch, address: e.target.value })}
                    placeholder="Enter full address"
                    className="w-full bg-neutral-800 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform"
                >
                  Post Request
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
