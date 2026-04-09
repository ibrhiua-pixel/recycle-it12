import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, MapPin, Phone, Globe, Clock, ChevronRight, Info, Upload, X, Loader2, Recycle, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { toast } from "sonner";
import { cn } from "../lib/utils";
import { useNavigate } from "react-router-dom";

// const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface Factory {
  name: string;
  distance: string;
  phone: string;
  website: string;
  address: string;
  hours: string;
  materials: string[];
}

export default function Scan() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { isDarkMode } = useTheme();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isCapturing, setIsCapturing] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [factories, setFactories] = useState<Factory[]>([]);
  const [showFactories, setShowFactories] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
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
      
      console.log("Scan: Requesting TTS for:", text);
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
        console.log("Scan: Audio data found, playing...");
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
      console.error("Scan: TTS API error, using SpeechSynthesis fallback:", err);
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(utterance);
      } catch (ssErr) {
        console.error("Scan: SpeechSynthesis fallback failed:", ssErr);
        toast.error("Voice synthesis failed.");
      }
    }
  };

  useEffect(() => {
    if (navigator.geolocation) {
      console.log("Requesting geolocation...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          console.log("Geolocation obtained:", pos.coords.latitude, pos.coords.longitude);
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => {
          console.error("Geolocation error:", err);
          toast.info("Location access denied. Factory search will be less accurate.");
        }
      );
    } else {
      console.warn("Geolocation is not supported by this browser.");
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
              video: { facingMode: "environment" }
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
                  console.log("Scan: Video playing successfully");
                } catch (playErr) {
                  console.error("Scan: Video play failed:", playErr);
                }
              }
            };

            videoRef.current.onloadedmetadata = handleReady;
            videoRef.current.onloadeddata = handleReady;
          }

        } catch (err) {
          console.error("Error accessing camera:", err);
          toast.error("Camera access denied or not available. Please check permissions.");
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

  const startCamera = () => {
    setIsCapturing(true);
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL("image/jpeg");
        setImage(dataUrl);
        setIsCapturing(false);
        analyzeImage(dataUrl);
      }
    }
  };

  const stopCamera = () => {
    setIsCapturing(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setImage(dataUrl);
        analyzeImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (base64Image: string) => {
    if (!isMountedRef.current) return;
    setAnalyzing(true);
    setScanProgress(0);
    console.log("Starting image analysis...");

    const progressInterval = setInterval(() => {
      setScanProgress(prev => {
        if (prev >= 95) {
          clearInterval(progressInterval);
          return 95;
        }
        return prev + Math.random() * 5;
      });
    }, 200);
    
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured");
      }

      const ai = new GoogleGenAI({ apiKey });

      // 1. Analyze Item
      console.log("Step 1: Analyzing item with Gemini...");
      const base64Data = base64Image.includes(",") ? base64Image.split(",")[1] : base64Image;
      
      if (!base64Data) {
        throw new Error("Invalid image data");
      }

      const userLocale = navigator.language || 'en-US';
      const locationContext = coords ? `at coordinates (lat: ${coords.lat}, lng: ${coords.lng})` : `in the region of ${userLocale}`;

      // @ts-ignore
      const analysisResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            role: "user",
            parts: [
              { text: `Analyze the item or scene in this image. 
              
              CRITICAL RULES:
              1. Identify and describe all significant objects in the view.
              2. Provide detailed information about the materials, condition, and potential use or disposal of the items.
              3. PROACTIVE VOICE: You MUST provide a friendly summary (summary field) even if the user is silent.
              4. SPEECH CONTENT: The summary MUST start with "I see..." then describe the items and provide one specific, helpful recycling or sustainability tip. Be engaging and proactive.
              5. Listen to the user's audio and address their specific questions or comments.
              
              Identify: 
              1. Item type or scene description, 
              2. Material category or primary components, 
              3. Condition (estimate), 
              4. Key features or materials, 
              5. Estimated value or impact range in the local currency of the user ${locationContext}. 
              6. A short, engaging, and friendly summary (max 25 words) of what you see, including a recycling tip.
              Return as JSON with keys: item_type, material_category, condition, key_materials (array), estimated_recycling_value_range, currency_symbol, summary.` },
              { inlineData: { mimeType: "image/jpeg", data: base64Data } }
            ],
          },
        ],
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              item_type: { type: Type.STRING },
              material_category: { type: Type.STRING },
              condition: { type: Type.STRING },
              key_materials: { type: Type.ARRAY, items: { type: Type.STRING } },
              estimated_recycling_value_range: { type: Type.STRING },
              currency_symbol: { type: Type.STRING },
              summary: { type: Type.STRING }
            },
            required: ["item_type", "material_category", "condition", "key_materials", "estimated_recycling_value_range", "summary"]
          }
        },
      });

      // @ts-ignore
      const analysisText = analysisResponse.text || "";
      console.log("Analysis response received:", analysisText);
      const analysisData = JSON.parse(analysisText);
      setResult({
        ...analysisData,
        currency_symbol: analysisData.currency_symbol || "$"
      });
      
      // Read the summary aloud
      if (analysisData.summary) {
        speak(analysisData.summary);
      }

      // Show item result immediately
      setShowFactories(true);

      // 2. Find Real Factories using Google Maps grounding
      console.log("Step 2: Searching for nearby factories...");
      try {
        // @ts-ignore
        const searchResponse = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [{ role: "user", parts: [{ text: `Find real recycling centers or factories that accept ${analysisData.material_category || "recyclable materials"} near my current location. Return a JSON list of 3 factories with: name, distance, phone, website, address, hours, and materials they accept.` }] }],
          config: { 
            tools: [{ googleMaps: {} }],
            toolConfig: {
              retrievalConfig: {
                latLng: {
                  latitude: coords?.lat || 37.7749,
                  longitude: coords?.lng || -122.4194
                }
              }
            }
          }
        });

        // @ts-ignore
        const searchText = searchResponse.text || "";
        console.log("Search response received:", searchText);
        
        // Try to extract JSON from the text response
        let factoryData = [];
        try {
          const jsonMatch = searchText.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            factoryData = JSON.parse(jsonMatch[0]);
          } else {
            // Fallback: Ask AI to format as JSON if it didn't
            // @ts-ignore
            const formatResponse = await ai.models.generateContent({
              model: "gemini-3-flash-preview",
              contents: [{ role: "user", parts: [{ text: `Format the following information about recycling centers into a JSON array of objects with keys: name, distance, phone, website, address, hours, materials. 
              Information: ${searchText}` }] }],
              config: { responseMimeType: "application/json" }
            });
            // @ts-ignore
            factoryData = JSON.parse(formatResponse.text || "[]");
          }
        } catch (e) {
          console.error("Failed to parse factory JSON:", e);
        }

        // Extract URIs from grounding metadata if available
        // @ts-ignore
        const groundingChunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (groundingChunks && Array.isArray(factoryData)) {
          factoryData = factoryData.map((f: any, i: number) => ({
            ...f,
            website: groundingChunks[i]?.maps?.uri || f.website || "#"
          }));
        }

        setFactories(Array.isArray(factoryData) ? factoryData : []);
      } catch (searchErr) {
        console.error("Factory search failed, but item was analyzed:", searchErr);
        toast.info("Could not find nearby factories, but item analysis is complete.");
      }
      
      console.log("Analysis complete!");
      setScanProgress(100);
    } catch (err: any) {
      console.error("Analysis error details:", err);
      let errorMessage = "Analysis failed. Please try again.";
      
      if (err.message?.includes("API_KEY_INVALID")) {
        errorMessage = "Invalid API Key. Please check your configuration.";
      } else if (err.message?.includes("quota")) {
        errorMessage = "API quota exceeded. Please try again later.";
      } else if (err instanceof SyntaxError) {
        errorMessage = "Failed to parse AI response. Please try again.";
      }
      
      toast.error(errorMessage);
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setShowFactories(false);
    setFactories([]);
  };

  return (
    <div onClick={handleInteraction} className="min-h-screen bg-app flex flex-col">
      <div className="relative flex-1 bg-black overflow-hidden">
        {!image && !isCapturing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 sm:gap-6 p-6 sm:p-8 text-center bg-app">
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500">
              <Recycle size={40} className="sm:w-12 sm:h-12" strokeWidth={1.5} />
            </div>
            <div className="space-y-1 sm:space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-app">{t("recyclableScanner")}</h2>
              <p className="text-neutral-500 text-xs sm:text-sm px-4">{t("scanInstructions")}</p>
            </div>
            <div className="flex flex-col w-full gap-3 max-w-xs">
              <button
                onClick={() => {
                  if (!audioContextRef.current) {
                    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
                  }
                  if (audioContextRef.current.state === 'suspended') {
                    audioContextRef.current.resume();
                  }
                  startCamera();
                }}
                className="w-full py-3.5 sm:py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform"
              >
                <Camera size={18} className="sm:w-5 sm:h-5" />
                {t("scanNow")}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3.5 sm:py-4 bg-card text-app rounded-2xl font-bold flex items-center justify-center gap-2 border border-app active:scale-95 transition-transform"
              >
                <Upload size={18} className="sm:w-5 sm:h-5" />
                {t("upload")}
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden"
              />
            </div>
          </div>
        )}

        {isCapturing && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}

        {image && (
          <img src={image} alt="Captured" className="w-full h-full object-cover" />
        )}

        <canvas ref={canvasRef} className="hidden" />

        {/* Overlay UI when capturing */}
        {isCapturing && (
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
            <div className="flex justify-between items-start pointer-events-auto">
              <button
                onClick={() => { stopCamera(); setIsCapturing(false); }}
                className="w-10 h-10 bg-neutral-900/50 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex justify-center pb-12 pointer-events-auto">
              <button
                onClick={captureImage}
                className="w-20 h-20 bg-white rounded-full border-8 border-white/20 flex items-center justify-center active:scale-95 transition-transform"
              >
                <div className="w-14 h-14 bg-white rounded-full border-2 border-neutral-950" />
              </button>
            </div>
          </div>
        )}

        {/* Analyzing Overlay */}
        <AnimatePresence>
          {analyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center gap-8 z-50 p-8 text-center overflow-hidden"
            >
              {/* Scanning Line Animation */}
              <motion.div 
                initial={{ top: "0%" }}
                animate={{ top: "100%" }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute left-0 right-0 h-1 bg-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.5)] z-10"
              />

              <div className="relative group">
                <div className="absolute -inset-4 bg-emerald-500/20 rounded-full blur-2xl animate-pulse" />
                <div className="relative w-32 h-32 rounded-full border-2 border-emerald-500/30 flex items-center justify-center">
                  <RefreshCw className="text-emerald-500 animate-spin" size={48} strokeWidth={1.5} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-4 h-4 bg-emerald-500 rounded-full animate-ping" />
                  </div>
                </div>
              </div>

              <div className="w-full max-w-xs space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <p className="text-emerald-500 font-bold uppercase tracking-[0.2em] text-xs">
                      {scanProgress < 30 ? "Initializing..." : scanProgress < 70 ? "Analyzing Materials..." : "Locating Centers..."}
                    </p>
                    <span className="text-emerald-500/60 font-mono text-[10px]">{Math.round(scanProgress)}%</span>
                  </div>
                  <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${scanProgress}%` }}
                      className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                    />
                  </div>
                </div>
                <p className="text-neutral-500 text-[10px] uppercase tracking-widest font-medium animate-pulse">
                  {t("analyzing")}
                </p>
              </div>

              {/* Decorative Tech Elements */}
              <div className="absolute top-12 left-12 w-24 h-24 border-l border-t border-emerald-500/20 rounded-tl-3xl" />
              <div className="absolute top-12 right-12 w-24 h-24 border-r border-t border-emerald-500/20 rounded-tr-3xl" />
              <div className="absolute bottom-12 left-12 w-24 h-24 border-l border-b border-emerald-500/20 rounded-bl-3xl" />
              <div className="absolute bottom-12 right-12 w-24 h-24 border-r border-b border-emerald-500/20 rounded-br-3xl" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Results Panel */}
      <AnimatePresence>
        {showFactories && result && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="bg-card rounded-t-[40px] p-8 space-y-8 max-h-[85vh] overflow-y-auto border-t border-app z-50 shadow-2xl"
          >
            <div className="w-12 h-1.5 bg-neutral-800 rounded-full mx-auto -mt-2 mb-4" />
            
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-app tracking-tight">{result.item_type || "Recyclable Item"}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-neutral-500 text-xs font-medium">{result.material_category || "Recyclable"}</span>
                  <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                    {result.condition || "Moderate"}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Est. Value</p>
                <p className="text-2xl font-light text-emerald-500 tracking-tighter">
                  {result.currency_symbol || "$"}{result.estimated_recycling_value_range || "0.05 - 0.50"}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] flex items-center gap-2">
                <Info size={12} /> Material Composition
              </h3>
              <div className="flex flex-wrap gap-2">
                {(result.key_materials || ["Copper", "Silicon", "Gold", "Plastic"]).map((mat: string) => (
                  <span key={mat} className="bg-card-hover px-4 py-2 rounded-2xl text-xs text-neutral-300 border border-app font-medium">
                    {mat}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-app">Real Nearby Factories</h3>
                <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest bg-emerald-500/10 px-2 py-1 rounded">
                  {factories.length} Verified
                </span>
              </div>

              <div className="space-y-4">
                {factories.length > 0 ? factories.map((factory, idx) => (
                  <motion.div
                    key={factory.name}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="bg-card-hover p-6 rounded-3xl border border-app space-y-4 group active:bg-neutral-800/50 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <h4 className="font-bold text-app text-lg group-hover:text-emerald-500 transition-colors">{factory.name}</h4>
                        <div className="flex items-center gap-1 text-emerald-500 text-[10px] font-bold uppercase tracking-widest">
                          <MapPin size={10} />
                          <span>{factory.distance || "Nearby"}</span>
                        </div>
                      </div>
                      <a 
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(factory.address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-neutral-950 shadow-lg shadow-emerald-500/20"
                      >
                        <Globe size={20} />
                      </a>
                    </div>

                    <p className="text-xs text-neutral-400 leading-relaxed">{factory.address}</p>

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-app">
                      <a href={`tel:${factory.phone}`} className="flex items-center gap-2 text-neutral-300 text-xs font-medium">
                        <div className="w-8 h-8 bg-card rounded-lg flex items-center justify-center text-neutral-500">
                          <Phone size={14} />
                        </div>
                        <span>Call</span>
                      </a>
                      <div className="flex items-center gap-2 text-neutral-300 text-xs font-medium">
                        <div className="w-8 h-8 bg-card rounded-lg flex items-center justify-center text-neutral-500">
                          <Clock size={14} />
                        </div>
                        <span>{factory.hours || "Open Now"}</span>
                      </div>
                    </div>
                  </motion.div>
                )) : (
                  <div className="py-12 flex flex-col items-center justify-center text-neutral-600 gap-3">
                    <Loader2 className="animate-spin" size={32} />
                    <p className="text-sm">Searching for real factories...</p>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={reset}
              className="w-full py-5 bg-card text-app rounded-2xl font-bold border border-app active:scale-95 transition-transform"
            >
              {t("scanAnother")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
