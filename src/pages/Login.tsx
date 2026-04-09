import React, { useState } from "react";
import { auth, googleProvider, appleProvider, db, storage, updateProfile, setDoc, doc, ref, uploadBytes, getDownloadURL } from "../firebase";
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Smartphone, Mail, Lock, ChevronRight, Globe as Google, Apple, User, Phone, Camera, Check, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const passwordRequirements = {
    length: password.length >= 8,
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    uppercase: /[A-Z]/.test(password),
  };

  const isPasswordStrong = Object.values(passwordRequirements).every(Boolean);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      console.log("Starting Google Login...");
      // Add custom parameters to force account selection
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, googleProvider);
      console.log("Google Login Success:", result.user.email);
      navigate("/");
    } catch (err: any) {
      console.error("Google Login Error:", err);
      if (err.code === 'auth/popup-blocked') {
        toast.error("Popup blocked! Please allow popups for this site or try again.");
      } else if (err.code === 'auth/popup-closed-by-user') {
        toast.error("Login cancelled. Please try again.");
      } else if (err.code === 'auth/operation-not-allowed') {
        toast.error("Google login is not enabled in Firebase Console.");
      } else if (err.code === 'auth/unauthorized-domain') {
        toast.error("This domain is not authorized for Firebase Auth. Please add it in Firebase Console.");
      } else {
        toast.error(`Google login failed: ${err.message || "Please check your Firebase configuration."}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    setLoading(true);
    try {
      console.log("Starting Apple Login...");
      const result = await signInWithPopup(auth, appleProvider);
      console.log("Apple Login Success:", result.user.email);
      navigate("/");
    } catch (err: any) {
      console.error("Apple Login Error:", err);
      if (err.code === 'auth/popup-blocked') {
        toast.error("Popup blocked! Please allow popups for this site or try again.");
      } else if (err.code === 'auth/popup-closed-by-user') {
        toast.error("Login cancelled. Please try again.");
      } else if (err.code === 'auth/operation-not-allowed') {
        toast.error("Apple login is not enabled in Firebase Console.");
      } else {
        toast.error(`Apple login failed: ${err.message || "Please check your Firebase configuration."}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isLogin && !isPasswordStrong) {
      toast.error("Please ensure your password meets all requirements.");
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        console.log("Creating user...");
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        console.log("User created:", user.uid);

        let photoURL = "";
        if (photoFile) {
          try {
            console.log("Uploading photo...");
            const storageRef = ref(storage, `profiles/${user.uid}`);
            await uploadBytes(storageRef, photoFile);
            photoURL = await getDownloadURL(storageRef);
            console.log("Photo uploaded:", photoURL);
          } catch (photoErr) {
            console.error("Photo upload failed:", photoErr);
            toast.error("Profile photo upload failed, but account was created.");
          }
        }

        console.log("Updating profile...");
        await updateProfile(user, {
          displayName: name,
          photoURL: photoURL,
        });

        console.log("Saving to Firestore...");
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          name,
          email,
          phone,
          photoURL,
          role: "user",
          points: 0,
          rank: "Novice",
          createdAt: new Date().toISOString(),
        });
        console.log("Firestore save complete");
      }
      navigate("/");
    } catch (err: any) {
      console.error("Full Auth Error Object:", err);
      const errorCode = err.code;
      const errorMessage = err.message;

      if (errorCode === 'auth/email-already-in-use') {
        toast.error("This email is already in use. Please log in instead.");
        setIsLogin(true); // Switch to login mode automatically
      } else if (errorCode === 'auth/weak-password') {
        toast.error("The password is too weak. Please use a stronger password.");
      } else if (errorCode === 'auth/invalid-email') {
        toast.error("The email address is badly formatted.");
      } else if (errorCode === 'auth/user-not-found' || errorCode === 'auth/wrong-password' || errorCode === 'auth/invalid-credential') {
        toast.error("Invalid email or password.");
      } else if (errorCode === 'auth/operation-not-allowed') {
        toast.error("This sign-in method is not enabled in Firebase Console.");
      } else if (errorMessage?.includes("offline")) {
        toast.error("Network error. Please check your internet connection.");
      } else {
        toast.error(errorMessage || "An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col p-8 space-y-12">
      {/* Logo Section */}
      <header className="flex flex-col items-center text-center space-y-4 pt-12">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center text-neutral-950 shadow-2xl shadow-emerald-500/20"
        >
          <Smartphone size={40} />
        </motion.div>
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tighter text-white">Recycle It</h1>
          <p className="text-neutral-500 text-sm font-medium uppercase tracking-[0.2em]">E-Waste Revolution</p>
        </div>
      </header>

      {/* Form Section */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex-1 flex flex-col space-y-8"
      >
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">{isLogin ? "Welcome Back" : "Create Account"}</h2>
          <p className="text-neutral-500 text-sm">Enter your details to continue your recycling journey.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div className="flex flex-col items-center space-y-4 mb-6">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-full bg-neutral-900 border-2 border-dashed border-neutral-800 flex items-center justify-center overflow-hidden">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera size={32} className="text-neutral-700" />
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="absolute -bottom-1 -right-1 bg-emerald-500 p-2 rounded-full text-neutral-950 shadow-lg">
                    <Camera size={14} />
                  </div>
                </div>
                <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Profile Photo</p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">Full Name</label>
                <div className="bg-neutral-900 rounded-2xl border border-neutral-800 px-6 flex items-center gap-4">
                  <User size={18} className="text-neutral-500" />
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="bg-transparent border-none focus:ring-0 text-sm py-5 w-full text-neutral-200"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">Phone Number</label>
                <div className="bg-neutral-900 rounded-2xl border border-neutral-800 px-6 flex items-center gap-4">
                  <Phone size={18} className="text-neutral-500" />
                  <input 
                    type="tel" 
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="bg-transparent border-none focus:ring-0 text-sm py-5 w-full text-neutral-200"
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-2">
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">Email Address</label>
            <div className="bg-neutral-900 rounded-2xl border border-neutral-800 px-6 flex items-center gap-4">
              <Mail size={18} className="text-neutral-500" />
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="bg-transparent border-none focus:ring-0 text-sm py-5 w-full text-neutral-200"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">Password</label>
            <div className="bg-neutral-900 rounded-2xl border border-neutral-800 px-6 flex items-center gap-4">
              <Lock size={18} className="text-neutral-500" />
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-transparent border-none focus:ring-0 text-sm py-5 w-full text-neutral-200"
              />
            </div>
            
            {!isLogin && (
              <div className="grid grid-cols-2 gap-2 mt-4 px-2">
                <Requirement label="8+ Characters" met={passwordRequirements.length} />
                <Requirement label="Contains Number" met={passwordRequirements.number} />
                <Requirement label="Special Char" met={passwordRequirements.special} />
                <Requirement label="Uppercase" met={passwordRequirements.uppercase} />
              </div>
            )}
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-emerald-500 text-neutral-950 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform disabled:opacity-50"
          >
            {loading ? "Processing..." : <>{isLogin ? "Login" : "Sign Up"} <ChevronRight size={18} /></>}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-neutral-800"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
            <span className="bg-neutral-950 px-4 text-neutral-600">Or continue with</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={handleGoogleLogin}
            className="py-5 bg-neutral-900 text-white rounded-2xl font-bold flex items-center justify-center gap-3 border border-neutral-800 active:scale-95 transition-transform"
          >
            <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
              <span className="text-neutral-950 text-xs font-black">G</span>
            </div>
            Google
          </button>

          <button 
            onClick={handleAppleLogin}
            className="py-5 bg-neutral-900 text-white rounded-2xl font-bold flex items-center justify-center gap-3 border border-neutral-800 active:scale-95 transition-transform"
          >
            <Apple size={20} fill="white" />
            Apple
          </button>
        </div>

        <p className="text-center text-sm text-neutral-500">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-emerald-500 font-bold"
          >
            {isLogin ? "Sign Up" : "Login"}
          </button>
        </p>
      </motion.div>
    </div>
  );
}

function Requirement({ label, met }: { label: string; met: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={cn(
        "w-4 h-4 rounded-full flex items-center justify-center transition-colors",
        met ? "bg-emerald-500" : "bg-neutral-800"
      )}>
        {met ? <Check size={10} className="text-neutral-950" /> : <X size={10} className="text-neutral-600" />}
      </div>
      <span className={cn(
        "text-[10px] font-bold uppercase tracking-wider",
        met ? "text-emerald-500" : "text-neutral-600"
      )}>
        {label}
      </span>
    </div>
  );
}
