import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { GoogleGenAI } from "@google/genai";
import { toast } from "sonner";

interface Observation {
  text: string;
  timestamp: Date;
}

interface VisionContextType {
  isAnalyzing: boolean;
  observations: Observation[];
  isCameraActive: boolean;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  startVision: () => Promise<void>;
  stopVision: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

const VisionContext = createContext<VisionContextType | undefined>(undefined);

export const VisionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isMountedRef = useRef(true);
  const isAnalyzingRef = useRef(false);
  const loopTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    canvasRef.current = document.createElement("canvas");
    return () => {
      isMountedRef.current = false;
      stopVision();
    };
  }, []);

  const speak = async (text: string) => {
    if (!isMountedRef.current || !text || isMuted) return;
    try {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) return;

      const ai = new GoogleGenAI({ apiKey });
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
      if (base64Audio && audioContextRef.current) {
        const binaryString = atob(base64Audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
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
      }
    } catch (err) {
      console.error("VisionContext: TTS error:", err);
      // Fallback
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  const analyzeFrame = async () => {
    if (!isMountedRef.current || isAnalyzingRef.current || !videoRef.current || !canvasRef.current || !isCameraActive) return;
    if (videoRef.current.readyState < 2) {
      loopTimeoutRef.current = setTimeout(analyzeFrame, 500);
      return;
    }

    isAnalyzingRef.current = true;
    setIsAnalyzing(true);

    try {
      const context = canvasRef.current.getContext("2d");
      if (!context) return;

      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0);
      const base64Image = canvasRef.current.toDataURL("image/jpeg", 0.6).split(",")[1];

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("API Key missing");

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { role: "user", parts: [
            { text: "Analyze this image. You are a recycling expert. Return JSON with 'audio' (short summary + tip) and 'description' (detailed log). Be proactive and helpful." },
            { inlineData: { data: base64Image, mimeType: "image/jpeg" } }
          ]}
        ],
        config: { responseMimeType: "application/json" }
      });

      const text = response.text;
      if (!text) throw new Error("Empty response from AI");

      let result;
      try {
        result = JSON.parse(text);
      } catch (e) {
        console.warn("VisionContext: Failed to parse JSON, using raw text");
        result = { audio: text.slice(0, 100), description: text };
      }

      if (result.audio) speak(result.audio);
      if (result.description) {
        setObservations(prev => [{ text: result.description, timestamp: new Date() }, ...prev].slice(0, 20));
      }
    } catch (err) {
      console.error("VisionContext: Analysis error:", err);
    } finally {
      isAnalyzingRef.current = false;
      setIsAnalyzing(false);
      // Continuous loop with minimal delay
      if (isMountedRef.current && isCameraActive) {
        loopTimeoutRef.current = setTimeout(analyzeFrame, 500);
      }
    }
  };

  const startVision = async () => {
    if (isCameraActive) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsCameraActive(true);
        // Start loop
        analyzeFrame();
      }
    } catch (err) {
      console.error("VisionContext: Camera error:", err);
      toast.error("Could not access camera.");
    }
  };

  const stopVision = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
    if (loopTimeoutRef.current) clearTimeout(loopTimeoutRef.current);
    setIsCameraActive(false);
    setIsAnalyzing(false);
    isAnalyzingRef.current = false;
  };

  return (
    <VisionContext.Provider value={{ isAnalyzing, observations, isCameraActive, isMuted, setIsMuted, startVision, stopVision, videoRef }}>
      {children}
      {/* Hidden video element to keep the stream alive globally */}
      <video 
        ref={videoRef} 
        className="hidden" 
        playsInline 
        muted 
        autoPlay
      />
    </VisionContext.Provider>
  );
};

export const useVision = () => {
  const context = useContext(VisionContext);
  if (!context) throw new Error("useVision must be used within a VisionProvider");
  return context;
};
