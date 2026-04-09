import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase";
import { UserProfile } from "../types";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthReady: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      console.log("Auth state changed:", user?.email || "No user");
      try {
        setUser(user);
        if (user) {
          const userDocRef = doc(db, "users", user.uid);
          let userDoc;
          try {
            userDoc = await getDoc(userDocRef);
          } catch (getErr) {
            console.error("Error fetching user doc:", getErr);
            // If we can't even get the doc, we might have a permissions issue or config issue
            throw getErr;
          }
          
          if (!userDoc.exists()) {
            console.log("Creating new user profile for:", user.uid);
            const newProfile: UserProfile = {
              uid: user.uid,
              name: user.displayName || "User",
              email: user.email || "",
              photoURL: user.photoURL || "",
              role: "user",
              points: 0,
              rank: "Novice",
            };
            try {
              await setDoc(userDocRef, newProfile);
              setProfile(newProfile);
            } catch (setErr) {
              console.error("Error creating user profile:", setErr);
              // Profile creation failed, but user is still authenticated
              // We'll set a temporary profile so the app doesn't crash
              setProfile(newProfile);
            }
          } else {
            setProfile(userDoc.data() as UserProfile);
          }

          // Listen for real-time updates
          if (unsubscribeProfile) unsubscribeProfile();
          unsubscribeProfile = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
              setProfile(doc.data() as UserProfile);
            }
          }, (error) => {
            console.error("Profile Snapshot Error:", error);
          });
        } else {
          setProfile(null);
          if (unsubscribeProfile) unsubscribeProfile();
        }
      } catch (error) {
        console.error("Auth Context Error:", error);
      } finally {
        setLoading(false);
        setIsAuthReady(true);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAuthReady }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
