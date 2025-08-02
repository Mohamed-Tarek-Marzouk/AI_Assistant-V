
"use client";

import type { User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase"; // Import googleProvider
import { onAuthStateChanged, signOut as firebaseSignOut, signInWithPopup } from "firebase/auth"; // Import signInWithPopup
import { FirebaseError } from "firebase/app";
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "./language-context"; // Import useLanguage

interface AuthContextType {
  currentUser: User | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<void>; 
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useLanguage(); // Get t function

  useEffect(() => {
    // Check if auth object is valid before using it
    if (auth && typeof auth.onAuthStateChanged === 'function') {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
        setIsLoading(false);
      });
      return () => unsubscribe();
    } else {
      // If auth is not initialized, stop loading and proceed without a user.
      // This prevents the app from crashing and will show the login page.
      console.warn("Firebase Auth is not initialized correctly. Authentication will not work until Firebase config is provided.");
      setIsLoading(false);
    }
  }, []);

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      toast({ title: t('logOutSuccessTitle', "Logged Out"), description: t('logOutSuccessDesc', "You have been successfully logged out.") });
      router.push("/auth/login");
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({ variant: "destructive", title: t('logOutErrorTitle', "Logout Error"), description: t('logOutErrorDesc', "Failed to log out. Please try again.") });
    }
  };

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast({
        title: t('loginSuccessTitle', "Login Successful!"),
        description: t('loginSuccessMessage', "Welcome! You're signed in."),
      });
      router.push("/");

    } catch (error: any) {
      console.error("Google Sign-In error:", error);
      
      let errorTitle = t('googleSignInErrorTitle', "Google Sign-In Failed");
      let errorMessageKey = 'googleSignInErrorDefault';
      let errorMessageFallback = "Failed to sign in with Google. Please try again.";

      if (error instanceof FirebaseError) {
        switch (error.code) {
          case 'auth/account-exists-with-different-credential':
            errorMessageKey = 'googleSignInErrorAccountExists';
            errorMessageFallback = "An account already exists with this email address but different sign-in credentials. Try signing in with a different method.";
            break;
          case 'auth/popup-closed-by-user':
            errorMessageKey = 'googleSignInErrorPopupClosed';
            errorMessageFallback = "Google Sign-In popup was closed before completion.";
            break;
          default:
            errorMessageKey = 'googleSignInErrorFirebaseGeneric';
            errorMessageFallback = "An issue occurred during Google Sign-In. Please check your connection or try again.";
            break;
        }
      }
      
      toast({
        variant: "destructive",
        title: errorTitle,
        description: t(errorMessageKey, errorMessageFallback),
      });
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, signOut, signInWithGoogle }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
