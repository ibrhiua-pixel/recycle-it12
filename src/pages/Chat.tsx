import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2, Trash2, Info, Camera, Image as ImageIcon, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI } from "@google/genai";
import { cn } from "../lib/utils";
import { toast } from "sonner";

interface Message {
  role: "user" | "bot";
  content: string;
  timestamp: Date;
  image?: string;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dynamic Greeting
  useEffect(() => {
    setMessages([{
      role: "bot",
      content: "Hello! I'm your Recycling Guide Assistant. You can ask me questions or send me a photo of an item to identify if it's recyclable!",
      timestamp: new Date(),
    }]);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || isLoading) return;

    const userMessage: Message = {
      role: "user",
      content: input || (selectedImage ? "Analyze this image for recycling." : ""),
      timestamp: new Date(),
      image: selectedImage || undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    const currentInput = input;
    const currentImage = selectedImage;
    
    setInput("");
    setSelectedImage(null);
    setIsLoading(true);

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing");
      }
      
      const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      let responseText = "";

      if (currentImage) {
        // Image Analysis
        const base64Data = currentImage.split(",")[1];
        const response = await genAI.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [
            {
              role: "user",
              parts: [
                { text: currentInput || "Analyze this item for recycling. Tell me what it is, if it's recyclable, and how to dispose of it properly." },
                { inlineData: { mimeType: "image/jpeg", data: base64Data } }
              ],
            },
          ],
        });
        responseText = response.text || "I couldn't analyze that image.";
      } else {
        // Text Chat
        const chat = genAI.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [
            { role: "user", parts: [{ text: currentInput }] }
          ],
          config: {
            systemInstruction: "You are a helpful and expert Recycling Guide Assistant. Your goal is to provide accurate information on how to recycle various items, explain recycling symbols, offer tips on waste reduction, and encourage sustainable living. Be concise, friendly, and practical.",
          }
        });
        const result = await chat;
        responseText = result.text || "I'm sorry, I couldn't process that request.";
      }

      const botMessage: Message = {
        role: "bot",
        content: responseText,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error: any) {
      console.error("Chat error details:", error);
      let errorMessage = "Sorry, I encountered an error. Please try again later.";
      
      if (error?.message?.includes("API_KEY_INVALID")) {
        errorMessage = "Invalid API Key. Please check your configuration.";
      } else if (error?.message?.includes("quota")) {
        errorMessage = "API quota exceeded. Please try again in a moment.";
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content: errorMessage,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] p-4 sm:p-6 space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
            <Bot size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold">Recycling Guide</h1>
            <p className="text-xs text-neutral-500">AI-Powered Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Trash icon removed as requested */}
        </div>
      </header>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={cn(
                "flex gap-3 max-w-[85%]",
                msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                msg.role === "user" ? "bg-emerald-500 text-neutral-950" : "bg-neutral-800 text-neutral-400"
              )}>
                {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className="flex flex-col gap-2">
                {msg.image && (
                  <div className="rounded-2xl overflow-hidden border border-neutral-800 max-w-xs">
                    <img src={msg.image} alt="User upload" className="w-full object-cover" />
                  </div>
                )}
                <div className={cn(
                  "p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap",
                  msg.role === "user" 
                    ? "bg-emerald-500 text-neutral-950 font-medium rounded-tr-none" 
                    : "bg-neutral-900 text-neutral-300 border border-neutral-800 rounded-tl-none"
                )}>
                  {msg.content}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <div className="flex gap-3 mr-auto max-w-[85%]">
            <div className="w-8 h-8 rounded-lg bg-neutral-800 text-neutral-400 flex items-center justify-center animate-pulse">
              <Bot size={16} />
            </div>
            <div className="bg-neutral-900 p-4 rounded-2xl rounded-tl-none border border-neutral-800">
              <Loader2 size={16} className="animate-spin text-emerald-500" />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <AnimatePresence>
          {selectedImage && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-emerald-500 group"
            >
              <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute top-1 right-1 p-1 bg-black/50 rounded-full text-white hover:bg-black/80 transition-colors"
              >
                <X size={12} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="bg-neutral-900 p-2 rounded-2xl border border-neutral-800 flex items-center gap-2 shadow-2xl">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-3 text-neutral-500 hover:text-emerald-500 transition-colors"
            title="Upload Photo"
          >
            <Camera size={20} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            className="hidden"
          />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ask about recycling..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-sm px-4 py-3"
          />
          <button
            onClick={handleSend}
            disabled={(!input.trim() && !selectedImage) || isLoading}
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
              (input.trim() || selectedImage) && !isLoading 
                ? "bg-emerald-500 text-neutral-950 shadow-lg shadow-emerald-500/20" 
                : "bg-neutral-800 text-neutral-600"
            )}
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[10px] text-neutral-600 justify-center">
        <Info size={12} />
        <span>AI can make mistakes. Always verify with local recycling guidelines.</span>
      </div>
    </div>
  );
}
