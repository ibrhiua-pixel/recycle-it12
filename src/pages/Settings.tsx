import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useLanguage } from "../contexts/LanguageContext";
import { ChevronRight, User, Shield, HelpCircle, Trash2, Save, Camera, Edit3, Moon, Sun, Languages } from "lucide-react";
import { motion } from "motion/react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export default function Settings() {
  const { profile } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const [name, setName] = useState(profile?.name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || "");
  const [saving, setSaving] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 102400) { // 100KB limit
        toast.error("Image is too large. Please choose an image under 100KB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoURL(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      console.log("Updating profile:", { name, phone, photoURLSize: photoURL.length });
      await updateDoc(doc(db, "users", profile.uid), {
        name,
        phone,
        photoURL,
      });
      console.log("Profile updated successfully");
      toast.success(t("saveChanges") + "!");
    } catch (err: any) {
      console.error("Failed to update profile:", err);
      console.error("Error Code:", err.code);
      console.error("Error Message:", err.message);
      toast.error(`Failed to update profile: ${err.message || "Unknown error"}`);
    } finally {
      setSaving(false);
    }
  };

  const languages = [
    { code: "en", name: "English" },
    { code: "ar", name: "العربية" },
    { code: "fr", name: "Français" },
    { code: "es", name: "Español" },
  ];

  return (
    <div className="p-6 space-y-8 pb-24 bg-app text-app min-h-screen">
      {/* Header */}
      <header className="flex items-center gap-4">
        <button 
          onClick={() => window.history.back()}
          className="w-10 h-10 bg-card rounded-full flex items-center justify-center text-neutral-400 border border-app"
        >
          <ChevronRight className={cn(language === "ar" ? "" : "rotate-180")} size={20} />
        </button>
        <h1 className="text-2xl font-bold">{t("settings")}</h1>
      </header>

      {/* Profile Section */}
      <section className="space-y-6">
        <div className="flex flex-col items-center space-y-4">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-emerald-500/20 p-1">
              <img 
                src={photoURL || profile?.photoURL || "https://picsum.photos/seed/user/200"} 
                alt="Profile" 
                className="w-full h-full rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handlePhotoChange} 
              accept="image/*" 
              className="hidden" 
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-neutral-950 border-4 border-app"
            >
              <Camera size={14} />
            </button>
          </div>
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Change Profile Photo</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">{t("fullName")}</label>
            <div className="bg-card rounded-2xl border border-app px-6 flex items-center gap-4">
              <User size={18} className="text-neutral-500" />
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm py-4 w-full text-app"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">{t("phoneNumber")}</label>
            <div className="bg-card rounded-2xl border border-app px-6 flex items-center gap-4">
              <Edit3 size={18} className="text-neutral-500" />
              <input 
                type="tel" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+44 7000 000000"
                className="bg-transparent border-none focus:ring-0 text-sm py-4 w-full text-app"
              />
            </div>
          </div>
        </div>

        <button 
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform disabled:opacity-50"
        >
          {saving ? "Saving..." : <><Save size={18} /> {t("saveChanges")}</>}
        </button>
      </section>

      {/* Preferences */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">{t("preferences")}</h3>
        <div className="bg-card rounded-3xl border border-app overflow-hidden">
          
          {/* Dark Mode Toggle */}
          <div className="w-full p-5 flex items-center justify-between border-b border-app">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-neutral-800 rounded-2xl flex items-center justify-center text-neutral-400">
                {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
              </div>
              <span className="font-bold text-app">{t("darkMode")}</span>
            </div>
            <button 
              onClick={toggleTheme}
              className={cn(
                "w-12 h-6 rounded-full transition-colors relative",
                isDarkMode ? "bg-emerald-500" : "bg-neutral-700"
              )}
            >
              <div className={cn(
                "absolute top-1 w-4 h-4 bg-white rounded-full transition-transform",
                isDarkMode ? "right-1" : "left-1"
              )} />
            </button>
          </div>

          {/* Language Selector */}
          <div className="w-full p-5 space-y-4 border-b border-app">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-neutral-800 rounded-2xl flex items-center justify-center text-neutral-400">
                <Languages size={20} />
              </div>
              <span className="font-bold text-app">{t("language")}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setLanguage(lang.code as any)}
                  className={cn(
                    "py-2 px-4 rounded-xl text-xs font-bold border transition-all",
                    language === lang.code 
                      ? "bg-emerald-500 text-neutral-950 border-emerald-500" 
                      : "bg-neutral-800 text-neutral-400 border-neutral-700 hover:border-neutral-500"
                  )}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          </div>
          
          <button className="w-full p-5 flex items-center justify-between bg-card-hover transition-colors border-b border-app">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-neutral-800 rounded-2xl flex items-center justify-center text-neutral-400">
                <Shield size={20} />
              </div>
              <span className="font-bold text-app">{t("privacy")}</span>
            </div>
            <ChevronRight className="text-neutral-600" size={20} />
          </button>

          <button className="w-full p-5 flex items-center justify-between bg-card-hover transition-colors border-b border-app">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-neutral-800 rounded-2xl flex items-center justify-center text-neutral-400">
                <HelpCircle size={20} />
              </div>
              <span className="font-bold text-app">{t("help")}</span>
            </div>
            <ChevronRight className="text-neutral-600" size={20} />
          </button>

          <button className="w-full p-5 flex items-center justify-between bg-card-hover transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-500">
                <Trash2 size={20} />
              </div>
              <span className="font-bold text-rose-500">{t("deleteAccount")}</span>
            </div>
            <ChevronRight className="text-neutral-600" size={20} />
          </button>
        </div>
      </section>
    </div>
  );
}
