import React, { useRef, useState, useEffect } from "react";
import { 
  Camera, 
  RefreshCw, 
  MapPin, 
  Phone, 
  Globe, 
  Clock, 
  ChevronRight, 
  Info, 
  Upload, 
  X, 
  Loader2, 
  Recycle, 
  Zap, 
  Droplets, 
  Wind, 
  Trash2, 
  ArrowLeft,
  Activity,
  Cpu,
  Database,
  Layers,
  Maximize2,
  Minimize2,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Terminal,
  Shield,
  Activity as Pulse
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { toast } from "sonner";
import { cn } from "../lib/utils";
import { useNavigate } from "react-router-dom";
import { 
  LineChart, 
  Line, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar 
} from "recharts";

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

  // Fallback to show text immediately if it's not typing yet but we want to ensure visibility
  return <span className="font-mono">{displayedText || (delay === 0 ? "" : "")}</span>;
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const checkApiKey = () => {
  if (!process.env.GEMINI_API_KEY) {
    toast.error("Gemini API Key is missing. Please check your environment variables.");
    return false;
  }
  return true;
};

interface VisionResult {
  item_name: string;
  material_type: string;
  recyclability: number;
  environmental_impact: string;
  disposal_method: string;
  bin_color: string;
  co2_saved: string;
  water_saved: string;
  energy_saved: string;
  decomposition_time: string;
  recycled_products: string[];
  transformation_target: string;
  future_benefit_prediction: string;
  summary: string;
  estimated_value: number;
  currency_symbol: string;
  stats: { name: string; value: number }[];
}

export default function VisionPro() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isCapturing, setIsCapturing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<VisionResult | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [showHologram, setShowHologram] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanId, setScanId] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isMountedRef = useRef(true);

  const handleInteraction = async () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
      console.log("AudioContext resumed via user interaction");
    }
  };

  // Resume audio context on any user interaction
  useEffect(() => {
    window.addEventListener('click', handleInteraction);
    window.addEventListener('touchstart', handleInteraction);
    return () => {
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
    };
  }, []);

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(",")[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const speak = async (text: string) => {
    if (!isMountedRef.current || !text || text.toLowerCase().includes("waiting for item")) return;
    try {
      // Ensure AudioContext is active
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing. Please check your environment variables.");
      }
      const ai = new GoogleGenAI({ apiKey });
      
      console.log("VisionPro: Requesting TTS for:", text);
      // @ts-ignore
      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ role: "user", parts: [{ text: `Say clearly and concisely: ${text}` }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      // @ts-ignore
      const base64Audio = result.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      
      if (base64Audio) {
        console.log("VisionPro: Audio data found, playing...");
        const binaryString = atob(base64Audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        // Convert raw PCM (Int16, 24kHz) to Float32 for Web Audio API
        const pcm16 = new Int16Array(bytes.buffer, 0, Math.floor(bytes.byteLength / 2));
        const float32 = new Float32Array(pcm16.length);
        for (let i = 0; i < pcm16.length; i++) {
          float32[i] = pcm16[i] / 32768;
        }

        const audioBuffer = audioContextRef.current.createBuffer(1, float32.length, 24000);
        audioBuffer.getChannelData(0).set(float32);
        
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        source.start();
      } else {
        throw new Error("No audio data in response");
      }
    } catch (err) {
      console.error("VisionPro: TTS API error, using SpeechSynthesis fallback:", err);
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(utterance);
      } catch (ssErr) {
        console.error("VisionPro: SpeechSynthesis fallback failed:", ssErr);
        toast.error("Voice synthesis failed.");
      }
    }
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.error("Geolocation error:", err)
      );
    }
  }, []);

  useEffect(() => {
    let activeStream: MediaStream | null = null;

    async function setupCamera() {
      if (isCapturing && videoRef.current) {
        try {
          let stream: MediaStream;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } }
            });
          } catch (videoErr) {
            console.error("Camera access failed:", videoErr);
            throw videoErr;
          }
          
          activeStream = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            
            const handleReady = async () => {
              if (isMountedRef.current && videoRef.current) {
                try {
                  await videoRef.current.play();
                  console.log("VisionPro: Video playing successfully");
                } catch (playErr) {
                  console.error("VisionPro: Video play failed:", playErr);
                }
              }
            };

            videoRef.current.onloadedmetadata = handleReady;
            videoRef.current.onloadeddata = handleReady;
          }

        } catch (err) {
          console.error("Error accessing camera:", err);
          toast.error("Camera access denied.");
          setIsCapturing(false);
        }
      }
    }

    setupCamera();

    return () => {
      isMountedRef.current = false;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isCapturing]);

  const analyzeFrame = async () => {
    if (!isMountedRef.current || !checkApiKey()) return;
    if (!videoRef.current || !canvasRef.current || videoRef.current.readyState < 2) {
      toast.error("Camera stream not ready. Please try again.");
      return;
    }
    
    setAnalyzing(true);
    setScanProgress(0);
    setShowHologram(false);
    
    const progressInterval = setInterval(() => {
      setScanProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + 2;
      });
    }, 50);

    try {
      const context = canvasRef.current.getContext("2d");
      if (!context) return;

      const videoWidth = videoRef.current.videoWidth;
      const videoHeight = videoRef.current.videoHeight;

      if (videoWidth === 0 || videoHeight === 0) {
        toast.error("Camera stream dimensions are invalid. Please try again.");
        return;
      }

      canvasRef.current.width = videoWidth;
      canvasRef.current.height = videoHeight;
      context.drawImage(videoRef.current, 0, 0);
      
      const dataUrl = canvasRef.current.toDataURL("image/jpeg", 0.8);
      setCapturedImage(dataUrl);
      const base64Data = dataUrl.split(",")[1];

      const userLocale = navigator.language || 'en-US';
      const locationContext = coords ? `at coordinates (lat: ${coords.lat}, lng: ${coords.lng})` : `in the region of ${userLocale}`;

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing. Please check your environment variables.");
      }
      const ai = new GoogleGenAI({ apiKey });

      // @ts-ignore
      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            role: "user",
            parts: [
              { text: `Analyze this object or scene for a high-end futuristic presentation. 
              
              CRITICAL RULES:
              1. Identify and describe all significant objects in the focus.
              2. Provide deep insights into the composition, purpose, and environmental footprint of the items.
              3. PROACTIVE VOICE: You MUST provide a friendly summary (summary field) even if the user is silent.
              4. SPEECH CONTENT: The summary MUST start with "I see..." then describe the items and provide one specific, helpful recycling or sustainability tip. Be engaging and proactive.
              5. Listen to the user's audio and address their specific questions or comments.
              
              Identify the object or scene accurately.
              Provide:
              - item_name: specific name (REQUIRED)
              - material_type: primary composition (REQUIRED)
              - recyclability: percentage (0-100)
              - environmental_impact: A data-driven summary of the environmental impact or origin of this specific item. (REQUIRED)
              - disposal_method: specific instructions or best practices (REQUIRED)
              - bin_color: recommended disposal category color
              - co2_saved: Scientifically accurate estimate of CO2 impact related to this item.
              - water_saved: Scientifically accurate estimate of water impact related to this item.
              - energy_saved: Scientifically accurate estimate of energy impact related to this item.
              - decomposition_time: estimated time if left in nature
              - recycled_products: array of 3 possible transformations or related products
              - transformation_target: what it could become (REQUIRED)
              - future_benefit_prediction: 1-sentence prediction about its lifecycle (REQUIRED)
              - summary: A short, engaging, and friendly summary (max 25 words) of the most important information, including a recycling tip.
              - estimated_value: Current realistic market value in the local currency of the user ${locationContext}.
              - currency_symbol: The symbol for the local currency of the user ${locationContext}.
              - stats: array of 5 objects { name: string, value: number }
              Return as JSON. Ensure all string fields are populated with high-quality data.` },
              { inlineData: { mimeType: "image/jpeg", data: base64Data } }
            ],
          },
        ],
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              item_name: { type: Type.STRING },
              material_type: { type: Type.STRING },
              recyclability: { type: Type.NUMBER },
              environmental_impact: { type: Type.STRING },
              disposal_method: { type: Type.STRING },
              bin_color: { type: Type.STRING },
              co2_saved: { type: Type.STRING },
              water_saved: { type: Type.STRING },
              energy_saved: { type: Type.STRING },
              decomposition_time: { type: Type.STRING },
              recycled_products: { type: Type.ARRAY, items: { type: Type.STRING } },
              transformation_target: { type: Type.STRING },
              future_benefit_prediction: { type: Type.STRING },
              summary: { type: Type.STRING },
              estimated_value: { type: Type.NUMBER },
              currency_symbol: { type: Type.STRING },
              stats: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    value: { type: Type.NUMBER }
                  }
                }
              }
            },
            required: ["item_name", "material_type", "environmental_impact", "disposal_method", "transformation_target", "future_benefit_prediction", "summary"]
          }
        },
      });

      // @ts-ignore
      const rawText = result.text || "";
      if (!rawText) {
        throw new Error("Empty response from AI");
      }
      
      let data;
      try {
        data = JSON.parse(rawText);
      } catch (e) {
        console.error("JSON Parse Error:", rawText);
        toast.error("AI returned invalid data format.");
        throw e;
      }
      
      setResult({
        item_name: data.item_name || "Unidentified Object",
        material_type: data.material_type || "Unknown Material",
        recyclability: data.recyclability || 0,
        environmental_impact: data.environmental_impact || "No impact data available.",
        disposal_method: data.disposal_method || "Follow local guidelines.",
        bin_color: data.bin_color || "gray",
        co2_saved: data.co2_saved || "0g",
        water_saved: data.water_saved || "0L",
        energy_saved: data.energy_saved || "0kWh",
        decomposition_time: data.decomposition_time || "Unknown",
        recycled_products: Array.isArray(data.recycled_products) ? data.recycled_products : [],
        transformation_target: data.transformation_target || "Raw Material",
        future_benefit_prediction: data.future_benefit_prediction || "Recycling helps preserve the planet.",
        summary: data.summary || "No summary available.",
        estimated_value: data.estimated_value || 0,
        currency_symbol: data.currency_symbol || "$",
        stats: Array.isArray(data.stats) ? data.stats : []
      });
      
      // Read the summary aloud
      if (data.summary) {
        speak(data.summary);
      }

      setScanId(prev => prev + 1);
      setTimeout(() => setShowHologram(true), 500);
    } catch (err) {
      console.error("Vision Pro Analysis error:", err);
      toast.error("AI Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
      setScanProgress(100);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  return (
    <div onClick={handleInteraction} className="fixed inset-0 bg-neutral-950 text-white overflow-hidden font-sans z-[9999]">
      {/* Immersive Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#10b98108_0%,_transparent_70%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-neutral-950 via-transparent to-neutral-950" />
        
        {/* Animated Data Stream Background */}
        <div className="absolute inset-0 opacity-20 overflow-hidden">
          {[...Array(15)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: -1000 }}
              animate={{ y: 1000 }}
              transition={{ 
                duration: Math.random() * 15 + 10, 
                repeat: Infinity, 
                ease: "linear",
                delay: Math.random() * 10
              }}
              className="absolute w-px h-64 bg-gradient-to-b from-transparent via-emerald-500 to-transparent"
              style={{ left: `${i * 7}%` }}
            />
          ))}
          {/* Floating Neural Nodes */}
          {[...Array(10)].map((_, i) => (
            <motion.div
              key={`node-${i}`}
              animate={{ 
                x: [0, Math.random() * 100 - 50, 0],
                y: [0, Math.random() * 100 - 50, 0],
                opacity: [0.1, 0.3, 0.1]
              }}
              transition={{ duration: 10 + Math.random() * 5, repeat: Infinity }}
              className="absolute w-1 h-1 bg-emerald-500 rounded-full blur-[1px]"
              style={{ 
                top: `${Math.random() * 100}%`, 
                left: `${Math.random() * 100}%` 
              }}
            />
          ))}
        </div>
      </div>

      {/* Top HUD */}
      <header className="absolute top-0 inset-x-0 p-4 sm:p-6 lg:p-10 flex justify-between items-start z-50">
        <div className="flex items-center gap-4 sm:gap-8">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 sm:w-14 sm:h-14 bg-white/5 backdrop-blur-3xl border border-white/10 rounded-xl sm:rounded-2xl flex items-center justify-center hover:bg-white/10 transition-all hover:scale-110 active:scale-95 group"
          >
            <ArrowLeft className="w-5 h-5 sm:w-7 sm:h-7 group-hover:-translate-x-1 transition-transform" />
          </button>
          <div className="space-y-0.5 sm:space-y-1">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_15px_#10b981]" />
              <h1 className="text-lg sm:text-2xl font-black tracking-tighter uppercase italic">Vision <span className="text-emerald-500">X-1</span></h1>
            </div>
            <p className="text-[8px] sm:text-[10px] text-neutral-500 font-bold uppercase tracking-[0.3em] sm:tracking-[0.5em] flex items-center gap-2">
              <Terminal size={10} className="text-emerald-500/50" />
              Neural Extraction Protocol v2.4
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-8">
          <div className="hidden md:flex items-center gap-8 px-6 py-3 bg-white/5 backdrop-blur-3xl border border-white/10 rounded-2xl">
            <div className="flex flex-col items-center">
              <p className="text-[8px] text-neutral-500 font-bold uppercase tracking-widest mb-1">System Load</p>
              <div className="flex gap-0.5">
                {[...Array(10)].map((_, i) => (
                  <motion.div 
                    key={i} 
                    animate={{ height: [8, 12, 8] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.1 }}
                    className={cn("w-1 h-3 rounded-full", i < 6 ? "bg-emerald-500" : "bg-white/10")} 
                  />
                ))}
              </div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="text-right">
              <p className="text-[8px] text-neutral-500 font-bold uppercase tracking-widest">Latency</p>
              <p className="text-sm font-mono text-emerald-500">14ms</p>
            </div>
          </div>
          
          <button 
            onClick={toggleFullscreen}
            className="w-10 h-10 sm:w-14 sm:h-14 bg-white/5 backdrop-blur-3xl border border-white/10 rounded-xl sm:rounded-2xl flex items-center justify-center hover:bg-white/10 transition-all"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5 sm:w-6 sm:h-6" /> : <Maximize2 className="w-5 h-5 sm:w-6 sm:h-6" />}
          </button>
        </div>
      </header>

      {/* Main Presentation Stage */}
      <main className="relative w-full h-full flex flex-col lg:flex-row items-center justify-center p-4 sm:p-10 lg:p-20 gap-8 overflow-y-auto lg:overflow-hidden">
        
        {/* Central Scanner Stage */}
        <div className="relative w-full max-w-6xl flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-0">
          
          {/* Left Data Panel */}
          <AnimatePresence>
            {showHologram && result && (
              <motion.div 
                initial={{ opacity: 0, x: -50, filter: "blur(10px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: -50 }}
                className="w-full lg:w-80 space-y-4 lg:space-y-6 z-20 lg:absolute lg:left-0 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto scrollbar-hide pb-10 lg:pb-0"
              >
                {/* Statistics Radar Chart - Moved Up */}
                <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[32px] lg:rounded-[40px] p-4 lg:p-6 h-48 lg:h-56 relative group overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
                  <p className="text-[8px] font-bold text-emerald-500/50 uppercase tracking-widest mb-2 text-center">Neural Analysis Profile</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={result.stats}>
                      <PolarGrid stroke="#333" />
                      <PolarAngleAxis dataKey="name" stroke="#666" fontSize={8} />
                      <Radar name="Material" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.4} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[32px] lg:rounded-[40px] p-6 lg:p-8 space-y-4 lg:space-y-6 relative group overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Cpu size={16} className="text-emerald-500" />
                      <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Entity Signature</p>
                    </div>
                    <div className="px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-md">
                      <p className="text-[8px] font-bold text-emerald-500 uppercase">Verified</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-2xl lg:text-3xl font-black tracking-tighter uppercase italic leading-none">
                      <Typewriter key={`name-${scanId}`} text={result.item_name} speed={10} />
                    </h3>
                    <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-[0.3em]">
                      <Typewriter key={`material-label-${scanId}`} text={result.material_type} speed={15} delay={100} /> Composition
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 lg:gap-4">
                    <div className="bg-white/5 p-3 lg:p-4 rounded-2xl border border-white/5 group-hover:border-emerald-500/20 transition-colors">
                      <p className="text-[8px] text-neutral-500 font-bold uppercase mb-1">Material</p>
                      <p className="text-xs font-bold truncate">
                        <Typewriter key={`material-${scanId}`} text={result.material_type} speed={10} delay={200} />
                      </p>
                    </div>
                    <div className="bg-white/5 p-3 lg:p-4 rounded-2xl border border-white/5 group-hover:border-emerald-500/20 transition-colors">
                      <p className="text-[8px] text-neutral-500 font-bold uppercase mb-1">Market Value</p>
                      <p className="text-xs font-black text-emerald-500">
                        {result.currency_symbol}
                        <Typewriter key={`value-${scanId}`} text={result.estimated_value?.toString() || "0"} speed={15} delay={100} />
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <div className="space-y-2">
                      <p className="text-[8px] text-neutral-500 font-bold uppercase tracking-widest">Environmental Impact</p>
                      <p className="text-[10px] leading-relaxed text-neutral-400">
                        <Typewriter key={`impact-${scanId}`} text={result.environmental_impact} speed={5} delay={300} />
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500 border border-emerald-500/20 shrink-0">
                        <Trash2 size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[8px] text-neutral-500 font-bold uppercase">Disposal Protocol</p>
                        <p className="text-xs font-medium italic text-neutral-300">
                          <Typewriter key={`disposal-${scanId}`} text={result.disposal_method} speed={10} delay={200} />
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Central Hologram Stage */}
          <div className="relative w-full max-w-[500px] lg:w-[600px] aspect-square flex items-center justify-center">
            {/* Base Ring & Lighting */}
            <div className="absolute bottom-0 w-[80%] h-24 lg:h-32 bg-emerald-500/10 blur-[80px] lg:blur-[120px] rounded-full transform rotate-x-60" />
            <div className="absolute bottom-12 w-64 lg:w-80 h-64 lg:h-80 border border-emerald-500/5 rounded-full animate-[spin_20s_linear_infinite]" />
            
            {/* Camera Viewport / Hologram Stage */}
            <div className="relative w-full h-full flex items-center justify-center">
              <AnimatePresence mode="wait">
                {!showHologram ? (
                  <motion.div 
                    key="camera"
                    initial={{ opacity: 0, scale: 0.9, filter: "blur(20px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ 
                      opacity: 0, 
                      scale: 1.1, 
                      filter: "brightness(3) blur(10px)",
                      transition: { duration: 0.8, ease: "easeInOut" }
                    }}
                    className="relative w-[300px] sm:w-[400px] lg:w-[450px] aspect-square rounded-[40px] lg:rounded-[60px] overflow-hidden border border-white/10 shadow-[0_0_80px_rgba(16,185,129,0.05)]"
                  >
                    {!isCapturing ? (
                      <div className="absolute inset-0 bg-neutral-900 flex flex-col items-center justify-center p-8 lg:p-12 text-center">
                        <div className="w-16 h-16 lg:w-24 lg:h-24 bg-emerald-500/10 rounded-2xl lg:rounded-3xl flex items-center justify-center text-emerald-500 mb-6 lg:mb-8 border border-emerald-500/20">
                          <Camera className="w-8 h-8 lg:w-12 lg:h-12" strokeWidth={1.5} />
                        </div>
                        <h2 className="text-xl lg:text-2xl font-bold mb-4 tracking-tight">Initialize Neural Link</h2>
                        <button 
                          onClick={() => {
                            if (!audioContextRef.current) {
                              audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
                            }
                            if (audioContextRef.current.state === 'suspended') {
                              audioContextRef.current.resume();
                            }
                            setIsCapturing(true);
                          }}
                          className="px-6 lg:px-10 py-3 lg:py-4 bg-emerald-500 text-neutral-950 rounded-xl lg:rounded-2xl font-black uppercase text-[10px] lg:text-xs tracking-[0.3em] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20"
                        >
                          Establish Connection
                        </button>
                      </div>
                    ) : (
                      <>
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover grayscale-[0.2] contrast-125" />
                        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/40 to-transparent" />
                        
                        {/* HUD Overlays */}
                        <div className="absolute inset-0 p-6 lg:p-8 pointer-events-none">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="text-[8px] font-bold text-emerald-500 uppercase tracking-widest">Tracking</p>
                              <div className="flex gap-1">
                                {[...Array(4)].map((_, i) => (
                                  <motion.div 
                                    key={i}
                                    animate={{ opacity: [0.2, 1, 0.2] }}
                                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                                    className="w-1.5 h-1.5 bg-emerald-500 rounded-full" 
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Central Reticle */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-32 lg:w-48 h-32 lg:h-48 border border-white/5 rounded-full flex items-center justify-center">
                              <div className="w-20 lg:w-32 h-20 lg:h-32 border border-emerald-500/20 rounded-full animate-pulse" />
                            </div>
                          </div>
                        </div>

                        <button 
                          onClick={analyzeFrame}
                          disabled={analyzing}
                          className="absolute bottom-6 lg:bottom-10 left-1/2 -translate-x-1/2 group"
                        >
                          <div className="relative">
                            <div className="absolute inset-0 bg-emerald-500 blur-2xl opacity-40 group-hover:opacity-60 transition-opacity" />
                            <div className="relative w-16 h-16 lg:w-20 lg:h-20 bg-emerald-500 rounded-full flex items-center justify-center text-neutral-950 shadow-2xl active:scale-90 transition-transform disabled:opacity-50">
                              {analyzing ? <RefreshCw className="animate-spin w-7 h-7 lg:w-8 lg:h-8" /> : <Sparkles className="w-7 h-7 lg:w-8 lg:h-8" />}
                            </div>
                          </div>
                        </button>
                      </>
                    )}
                  </motion.div>
                ) : (
                  <motion.div 
                    key="hologram"
                    initial={{ opacity: 0, y: 100, scale: 0.2, rotateX: 45 }}
                    animate={{ 
                      opacity: 1, 
                      y: -20, 
                      scale: 1,
                      rotateX: 0,
                      rotateY: [0, 360]
                    }}
                    transition={{ 
                      opacity: { duration: 0.6 },
                      y: { duration: 1, ease: [0.23, 1, 0.32, 1] },
                      scale: { duration: 1, ease: [0.23, 1, 0.32, 1] },
                      rotateX: { duration: 1, ease: [0.23, 1, 0.32, 1] },
                      rotateY: { duration: 30, repeat: Infinity, ease: "linear" }
                    }}
                    className="relative w-full max-w-[400px] lg:w-[500px] aspect-square flex items-center justify-center perspective-1000"
                  >
                    {/* Holographic Stage */}
                    <div className="relative group">
                      <div className="absolute inset-0 bg-emerald-500 blur-[80px] lg:blur-[120px] opacity-30 animate-pulse" />
                      <div className="relative z-10 p-10 lg:p-16 bg-white/5 backdrop-blur-3xl rounded-[60px] lg:rounded-[80px] border border-white/10 shadow-[0_0_100px_rgba(16,185,129,0.15)] overflow-hidden">
                        <div className="absolute inset-0 bg-[linear-gradient(transparent_0%,rgba(16,185,129,0.05)_50%,transparent_100%)] bg-[size:100%_4px] animate-[scan_4s_linear_infinite]" />
                        <div className="relative z-10 transform-gpu flex flex-col items-center gap-6">
                          {capturedImage ? (
                            <div className="relative">
                              <img 
                                src={capturedImage} 
                                alt="Hologram" 
                                className="w-[150px] h-[150px] lg:w-[220px] lg:h-[220px] object-cover rounded-3xl opacity-80 mix-blend-screen grayscale brightness-150 contrast-125"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 border-2 border-emerald-500/30 rounded-3xl animate-pulse" />
                            </div>
                          ) : (
                            <Recycle className="w-[150px] h-[150px] lg:w-[220px] lg:h-[220px] text-emerald-400 drop-shadow-[0_0_30px_rgba(16,185,129,0.5)]" strokeWidth={0.3} />
                          )}
                          <div className="text-center">
                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.4em] animate-pulse">
                              Entity Identified
                            </p>
                            <h4 className="text-lg font-black text-white uppercase tracking-tighter mt-1">
                              <Typewriter key={`hologram-${scanId}`} text={result.item_name} speed={20} />
                            </h4>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dynamic Connection Lines - Only on Desktop */}
                    <svg className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none overflow-visible z-0">
                      <defs>
                        <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
                          <stop offset="50%" stopColor="#10b981" stopOpacity="0.5" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <motion.path 
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 1.5, delay: 0.5 }}
                        d="M 250,250 C 150,250 50,150 -150,150"
                        stroke="url(#lineGrad)"
                        strokeWidth="2"
                        fill="none"
                        className="filter blur-[1px]"
                      />
                      <motion.path 
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 1.5, delay: 0.7 }}
                        d="M 250,250 C 350,250 450,150 650,150"
                        stroke="url(#lineGrad)"
                        strokeWidth="2"
                        fill="none"
                        className="filter blur-[1px]"
                      />
                    </svg>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Data Panel */}
          <AnimatePresence>
            {showHologram && result && (
              <motion.div 
                initial={{ opacity: 0, x: 50, filter: "blur(10px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: 50 }}
                className="w-full lg:w-80 space-y-4 lg:space-y-6 z-20 lg:absolute lg:right-0 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto scrollbar-hide pb-10 lg:pb-0"
              >
                <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[32px] lg:rounded-[40px] p-6 lg:p-8 space-y-4 lg:space-y-6 relative">
                  <div className="absolute top-0 right-8 w-16 h-px bg-blue-500" />
                  <div className="flex items-center gap-3">
                    <Layers size={16} className="text-emerald-500" />
                    <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Transformation</p>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="w-16 h-16 lg:w-20 lg:h-20 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-center relative group">
                      <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
                      <Recycle className="w-7 h-7 lg:w-8 lg:h-8 text-neutral-600" />
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <ArrowRight className="text-emerald-500 animate-pulse shrink-0" />
                      <p className="text-[6px] font-bold text-emerald-500/50 uppercase">Processing</p>
                    </div>
                    <div className="w-16 h-16 lg:w-20 lg:h-20 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 flex items-center justify-center relative overflow-hidden">
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-0 border border-emerald-500/10 rounded-full scale-150"
                      />
                      <Zap className="w-7 h-7 lg:w-8 lg:h-8 text-emerald-500" />
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="text-[10px] text-neutral-500 font-bold uppercase mb-1">Target Product</p>
                    <p className="text-lg lg:text-xl font-bold text-emerald-500 truncate">
                      <Typewriter key={`target-${scanId}`} text={result.transformation_target} speed={15} delay={300} />
                    </p>
                  </div>
                </div>

                  <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[32px] lg:rounded-[40px] p-6 lg:p-8 space-y-4 lg:space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Pulse size={16} className="text-emerald-500" />
                        <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Impact Analysis</p>
                      </div>
                      <p className="text-[8px] font-bold text-emerald-500/50 uppercase tracking-widest">Per Item</p>
                    </div>
                    <div className="space-y-3 lg:space-y-4">
                    <ImpactItem icon={Wind} label="CO2 Saved" value={result.co2_saved} color="emerald" scanId={scanId} />
                    <ImpactItem icon={Droplets} label="Water Saved" value={result.water_saved} color="blue" scanId={scanId} />
                    <ImpactItem icon={Zap} label="Energy Saved" value={result.energy_saved} color="amber" scanId={scanId} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Prediction Panel */}
        <AnimatePresence>
          {showHologram && result && (
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-5xl z-50 mt-8 lg:mt-0 lg:absolute lg:bottom-10 lg:inset-x-20 lg:mx-auto"
            >
              <div className="bg-neutral-900/80 backdrop-blur-3xl border border-white/10 rounded-[24px] lg:rounded-[32px] p-6 lg:p-8 flex flex-col md:flex-row items-center gap-6 lg:gap-10 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 shadow-[0_0_20px_#10b981]" />
                
                <div className="flex items-center gap-4 lg:gap-6 shrink-0">
                  <div className="w-12 h-12 lg:w-16 lg:h-16 bg-emerald-500 rounded-xl lg:rounded-2xl flex items-center justify-center text-neutral-950 shadow-lg">
                    <TrendingUp className="w-6 h-6 lg:w-8 lg:h-8" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Future Projection</p>
                    <p className="text-base lg:text-lg font-bold">Global Scalability</p>
                  </div>
                </div>

                <div className="flex-1 text-sm lg:text-lg text-neutral-300 font-medium leading-relaxed italic md:border-l md:border-white/10 md:pl-6 lg:pl-10 text-center md:text-left">
                  "<Typewriter key={`prediction-${scanId}`} text={result.future_benefit_prediction} speed={10} delay={400} />"
                </div>

                <div className="hidden xl:flex items-center gap-8 shrink-0">
                  <div className="text-right">
                    <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Confidence</p>
                    <p className="text-2xl font-black text-emerald-500">99.2%</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scanning Overlay */}
        {analyzing && (
          <div className="absolute inset-0 bg-neutral-950/90 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-6 sm:p-10 lg:p-20 overflow-hidden">
            {/* Background Grid for Scanning */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b981_1px,transparent_1px),linear-gradient(to_bottom,#10b981_1px,transparent_1px)] bg-[size:40px_40px]" />
            </div>

            <div className="relative w-full max-w-[500px] aspect-square flex items-center justify-center">
              {/* Spinning Rings */}
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-2 border-emerald-500/20 border-dashed rounded-full"
              />
              <motion.div 
                animate={{ rotate: -360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                className="absolute inset-4 sm:inset-8 border border-emerald-500/10 rounded-full"
              />
              
              {/* Scanning Progress Circle */}
              <div className="relative w-48 sm:w-64 lg:w-80 h-48 sm:h-64 lg:h-80">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 320 320">
                  <circle
                    cx="160"
                    cy="160"
                    r="150"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    className="text-white/5"
                  />
                  <motion.circle
                    cx="160"
                    cy="160"
                    r="150"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray={942}
                    animate={{ strokeDashoffset: 942 - (942 * scanProgress) / 100 }}
                    className="text-emerald-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-4xl sm:text-6xl font-black text-emerald-500 tabular-nums">{scanProgress}%</p>
                  <p className="text-[8px] sm:text-[10px] font-bold text-neutral-500 uppercase tracking-[0.3em] sm:tracking-[0.5em] mt-1 sm:mt-2">Neural Link</p>
                </div>
              </div>

              {/* Molecular Breakdown Particles */}
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ 
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0],
                    x: (Math.random() - 0.5) * 300,
                    y: (Math.random() - 0.5) * 300,
                  }}
                  transition={{ 
                    duration: 1.5, 
                    repeat: Infinity,
                    delay: i * 0.05
                  }}
                  className="absolute w-1 h-1 bg-emerald-400 rounded-full"
                />
              ))}
            </div>

            <div className="mt-8 lg:mt-12 text-center space-y-3 lg:space-y-4 max-w-md">
              <div className="flex items-center justify-center gap-4">
                <div className="h-px w-8 lg:w-12 bg-emerald-500/30" />
                <p className="text-emerald-500 font-black uppercase tracking-[0.4em] lg:tracking-[0.6em] text-[10px] lg:text-sm animate-pulse">Extraction in Progress</p>
                <div className="h-px w-8 lg:w-12 bg-emerald-500/30" />
              </div>
              <p className="text-neutral-500 text-[10px] font-mono leading-relaxed">
                ISOLATING_MOLECULAR_STRUCTURE...<br/>
                REMOVING_ENVIRONMENTAL_NOISE...<br/>
                GENERATING_HOLOGRAPHIC_RECONSTRUCTION...
              </p>
            </div>

            {/* Bottom HUD Telemetry during scan */}
            <div className="absolute bottom-10 lg:bottom-20 inset-x-6 sm:inset-x-10 lg:inset-x-20 flex justify-between items-end">
              <div className="space-y-3 lg:space-y-4">
                <div className="space-y-1">
                  <p className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">CPU Load</p>
                  <div className="w-32 lg:w-48 h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      animate={{ width: ["10%", "90%", "40%", "80%"] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="h-full bg-emerald-500" 
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">Memory</p>
                  <div className="w-32 lg:w-48 h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      animate={{ width: ["30%", "60%", "20%", "70%"] }}
                      transition={{ duration: 3, repeat: Infinity }}
                      className="h-full bg-blue-500" 
                    />
                  </div>
                </div>
              </div>
              <div className="hidden sm:block text-right font-mono text-[8px] lg:text-[10px] text-emerald-500/50 space-y-1">
                <p>LATENCY: 12ms</p>
                <p>PACKETS: 1024/s</p>
                <p>ENCRYPTION: AES-256</p>
              </div>
            </div>
          </div>
        )}
      </main>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

function ImpactItem({ icon: Icon, label, value, color, scanId }: any) {
  const colors = {
    emerald: "bg-emerald-500/10 text-emerald-500",
    blue: "bg-blue-500/10 text-blue-500",
    amber: "bg-amber-500/10 text-amber-500"
  };
  return (
    <div className="flex items-center gap-4 group/item">
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover/item:scale-110", colors[color as keyof typeof colors])}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-[8px] text-neutral-500 font-bold uppercase tracking-widest">{label}</p>
        <p className="text-base font-bold">
          <Typewriter key={`impact-item-${label}-${scanId}`} text={value} speed={15} delay={200} />
        </p>
      </div>
    </div>
  );
}

function ArrowRight(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}
