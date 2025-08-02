
"use client";

import type { UserSettings, UserSettingHabitWindowOption } from "@/types";
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react"; 
import { db } from "@/lib/firebase";
import { doc, setDoc, onSnapshot, type DocumentSnapshot, type FirestoreError, type Unsubscribe } from "firebase/firestore"; 
import { useAuth } from "./auth-context";
import { useToast } from "@/hooks/use-toast";

interface UserSettingsContextType {
  settings: UserSettings | null;
  isLoadingSettings: boolean;
  errorSettings: string | null;
  updateUserSettings: (newSettings: Partial<UserSettings>) => Promise<void>;
  getEffectiveHabitWindowDays: () => number;
}

const UserSettingsContext = createContext<UserSettingsContextType | undefined>(undefined);

export const UserSettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [errorSettings, setErrorSettings] = useState<string | null>(null);

  const { currentUser } = useAuth();
  const { toast } = useToast();
  const unsubscribeRef = useRef<Unsubscribe | null>(null); 

  useEffect(() => {
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    if (!currentUser?.uid) {
      setSettings(null);
      setIsLoadingSettings(false); 
      setErrorSettings(null);
      return; 
    }

    setIsLoadingSettings(true);
    setErrorSettings(null);

    const settingsDocRef = doc(db, "userSettings", currentUser.uid);

    const handleSnapshot = (docSnap: DocumentSnapshot) => {
      let currentSettingsData: UserSettings;
      const defaultTrue = (value: any) => value === undefined ? true : value;

      if (docSnap.exists()) {
        const data = docSnap.data() as Partial<UserSettings>; 
        currentSettingsData = {
          syncMode: data.syncMode || "automatic",
          habitTaskWindowOption: data.habitTaskWindowOption || "7",
          habitTaskCustomDays: data.habitTaskCustomDays === undefined ? 7 : data.habitTaskCustomDays,
          
          enableJournaling: defaultTrue(data.enableJournaling),
          enableJournalAIPrompts: defaultTrue(data.enableJournalAIPrompts),

          enableTaskFeatures: defaultTrue(data.enableTaskFeatures),
          enableFocusMode: defaultTrue(data.enableFocusMode),
          enableAITaskSuggestions: defaultTrue(data.enableAITaskSuggestions), 

          enableGoalFeatures: defaultTrue(data.enableGoalFeatures),
          enableAISuggestedHabits: defaultTrue(data.enableAISuggestedHabits),
          enableGoalHabitLinking: defaultTrue(data.enableGoalHabitLinking),
          
          enableNotes: defaultTrue(data.enableNotes),
          enableHabits: defaultTrue(data.enableHabits),
          enableReports: defaultTrue(data.enableReports),
          enableInsights: defaultTrue(data.enableInsights),
          enableInspirationMode: defaultTrue(data.enableInspirationMode),
          enableQuickWinsMode: defaultTrue(data.enableQuickWinsMode),
          enableAchievements: defaultTrue(data.enableAchievements),
          enableInteractiveAssistant: defaultTrue(data.enableInteractiveAssistant),
        };
      } else {
        currentSettingsData = { 
          syncMode: "automatic",
          habitTaskWindowOption: "7",
          habitTaskCustomDays: 7,
          enableJournaling: true,
          enableJournalAIPrompts: true,
          enableTaskFeatures: true,
          enableFocusMode: true,
          enableAITaskSuggestions: true,
          enableGoalFeatures: true,
          enableAISuggestedHabits: true,
          enableGoalHabitLinking: true,
          enableNotes: true,
          enableHabits: true,
          enableReports: true,
          enableInsights: true,
          enableInspirationMode: true,
          enableQuickWinsMode: true,
          enableAchievements: true,
          enableInteractiveAssistant: true,
        };
        setDoc(settingsDocRef, currentSettingsData, { merge: true })
          .catch(err => console.error("UserSettingsContext: Failed to save default settings:", err));
      }
      setSettings(currentSettingsData);
      setIsLoadingSettings(false);
    };

    const handleSnapshotError = (error: FirestoreError) => {
      console.error("UserSettingsContext: Error fetching user settings via snapshot:", error);
      const errorMsg = "Could not load your settings. Some features might be affected."; 
      setErrorSettings(errorMsg);
      toast({ title: "Settings Error", description: "Failed to load user settings.", variant: "destructive" });
      setIsLoadingSettings(false);
    };

    unsubscribeRef.current = onSnapshot(settingsDocRef, handleSnapshot, handleSnapshotError);

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [currentUser, toast]); 

  const updateUserSettings = useCallback(async (newSettings: Partial<UserSettings>) => {
    if (!currentUser) {
      toast({ title: "Authentication Error", description: "You must be logged in to update settings.", variant: "destructive" });
      return;
    }
    try {
      const settingsDocRef = doc(db, "userSettings", currentUser.uid);
      await setDoc(settingsDocRef, newSettings, { merge: true });
      toast({ title: "Settings Updated", description: "Your preferences have been saved." });
    } catch (error) {
      console.error("UserSettingsContext: Error updating user settings:", error);
      toast({ title: "Update Error", description: "Failed to save your settings. Please try again.", variant: "destructive" });
    }
  }, [currentUser, toast]);

  const getEffectiveHabitWindowDays = useCallback((): number => {
    if (!settings) return 7; 
    switch (settings.habitTaskWindowOption) {
      case "1": return 1;
      case "7": return 7;
      case "custom":
        const customDays = Number(settings.habitTaskCustomDays);
        return (!isNaN(customDays) && customDays >= 1 && customDays <= 60) ? customDays : 7;
      default: return 7;
    }
  }, [settings]);

  return (
    <UserSettingsContext.Provider value={{
        settings,
        isLoadingSettings,
        errorSettings,
        updateUserSettings,
        getEffectiveHabitWindowDays,
    }}>
      {children}
    </UserSettingsContext.Provider>
  );
};

export const useUserSettings = () => {
  const context = useContext(UserSettingsContext);
  if (context === undefined) {
    throw new Error("useUserSettings must be used within a UserSettingsProvider");
  }
  return context;
};
