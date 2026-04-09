import React, { useEffect, useState } from "react";
import { X, Eye, PhoneOff, VolumeX, Volume2, Bot as BotIcon, Play } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { useVision } from "../contexts/VisionContext";

interface VisionAssistantProps {
  onClose: () => void;
}

// --- Typewriter Component for Futuristic Decoding ---
function Typewriter({ text = "", speed = 10, delay = 0 }: { text?: string; speed?: number; delay?: number }) {
  const [displayedText, setDisplayedText] = useState("");
  
  useEffect(() => {
    const fullText = String(text || "");
    if (!fullText) {
      setDisplayedText("");
      return;
    }

    setDisplayedText("");
    let i = 0;
    let intervalId: any;
    
    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        if (i < fullText.length) {
          setDisplayedText(fullText.slice(0, i + 1));
          i++;
        } else {
          clearInterval(intervalId);
        }
      }, speed);
    }, delay);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [text, speed, delay]);

  return <span className="font-mono">{displayedText}</span>;
}

export default function VisionAssistant({ onClose }: VisionAssistantProps) {
  const { isAnalyzing, observations, isCameraActive, isMuted, setIsMuted, startVision, stopVision, videoRef } = useVision();
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (isCameraActive) setCallDuration(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isCameraActive]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-4xl aspect-video bg-neutral-900 rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col md:flex-row">
        {/* Left Side: Camera Feed */}
        <div className="relative flex-1 bg-black overflow-hidden">
          {isCameraActive ? (
            <div className="relative w-full h-full">
              <video
                ref={(el) => {
                  if (el && videoRef.current?.srcObject) {
                    el.srcObject = videoRef.current.srcObject;
                  }
                }}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              
              {/* Scanning Overlay */}
              <AnimatePresence>
                {isAnalyzing && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 pointer-events-none"
                  >
                    <div className="absolute inset-0 border-2 border-emerald-500/50 animate-pulse" />
                    <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500/50 animate-scan shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Status Indicators */}
              <div className="absolute top-4 left-4 flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-black/50 backdrop-blur-md rounded-full border border-white/10">
                  <div className={cn("w-2 h-2 rounded-full animate-pulse", isAnalyzing ? "bg-emerald-500" : "bg-red-500")} />
                  <span className="text-xs font-medium text-white uppercase tracking-wider">
                    {isAnalyzing ? "Analyzing" : "Live"}
                  </span>
                </div>
                <div className="px-3 py-1.5 bg-black/50 backdrop-blur-md rounded-full border border-white/10 text-xs font-mono text-white">
                  {formatDuration(callDuration)}
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 p-8 text-center">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                <BotIcon className="w-10 h-10 text-emerald-500" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold text-white">AI Vision Assistant</h3>
                <p className="text-neutral-400 max-w-xs mx-auto">
                  Start the AI to begin real-time object analysis and recycling guidance.
                </p>
              </div>
              <button
                onClick={() => startVision()}
                className="flex items-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-2xl transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
              >
                <Play className="w-5 h-5 fill-current" />
                START AI CALL
              </button>
            </div>
          )}
        </div>

        {/* Right Side: AI Log & Controls */}
        <div className="w-full md:w-80 bg-neutral-900 border-l border-white/10 flex flex-col">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BotIcon className="w-5 h-5 text-emerald-500" />
              <span className="font-bold text-white tracking-tight">AI LOG</span>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/5 rounded-xl transition-colors text-neutral-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {observations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-2 opacity-50">
                  <Eye className="w-8 h-8 text-neutral-600" />
                  <p className="text-xs text-neutral-500 italic">Waiting for visual data...</p>
                </div>
              ) : (
                observations.map((obs, idx) => (
                  <motion.div
                    key={obs.timestamp.getTime() + idx}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      "p-3 rounded-2xl border space-y-1",
                      idx === 0 ? "bg-emerald-500/10 border-emerald-500/20" : "bg-white/5 border-white/5"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-emerald-500/70 uppercase">Insight Detected</span>
                      <span className="text-[10px] font-mono text-neutral-500">
                        {obs.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-200 leading-relaxed">
                      {idx === 0 ? <Typewriter text={obs.text} speed={20} /> : obs.text}
                    </p>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Controls Footer */}
          <div className="p-4 bg-black/20 border-t border-white/10 flex items-center justify-center gap-4">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={cn(
                "p-4 rounded-2xl transition-all active:scale-95 border",
                isMuted 
                  ? "bg-red-500/10 border-red-500/20 text-red-500" 
                  : "bg-white/5 border-white/10 text-white hover:bg-white/10"
              )}
            >
              {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            </button>
            <button
              onClick={onClose}
              className="p-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl transition-all active:scale-95 border border-white/10"
              title="Close UI (AI keeps running)"
            >
              <X className="w-6 h-6" />
            </button>
            <button
              onClick={() => {
                stopVision();
                onClose();
              }}
              className="p-4 bg-red-500 hover:bg-red-400 text-white rounded-2xl transition-all active:scale-95 shadow-lg shadow-red-500/20"
              title="Stop AI Call"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scan {
          from { top: 0%; }
          to { top: 100%; }
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
      `}</style>
    </motion.div>
  );
}
