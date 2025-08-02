
"use client";

import type { Habit, NewHabitData, HabitLog, NewHabitLogData } from "@/types";
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot, 
  getDocs, 
  Timestamp,
  writeBatch,
  limit,
  type Unsubscribe, 
} from "firebase/firestore";
import { useAuth } from "./auth-context";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "./language-context";
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';
import { interpolate } from "@/lib/utils";
import { useUserSettings } from "./user-settings-context";

interface HabitContextType {
  habits: Habit[];
  isLoadingHabits: boolean;
  addHabit: (habitData: NewHabitData) => Promise<string | null>;
  updateHabit: (habitId: string, habitData: Partial<Omit<Habit, "id" | "userId" | "createdAt" | "updatedAt">>) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  
  habitLogs: HabitLog[];
  isLoadingLogs: boolean;
  fetchHabitLogsForDay: (date: string) => Promise<void>;
  logHabit: (habitId: string, date: string, completed: boolean, notes?: string) => Promise<string | null>;
  getHabitLog: (habitId: string, date: string) => HabitLog | undefined;
}

const HabitContext = createContext<HabitContextType | undefined>(undefined);

export const HabitProvider = ({ children }: { children: ReactNode }) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoadingHabits, setIsLoadingHabits] = useState(true);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false); 

  const { currentUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();
  const unsubscribeHabitsRef = useRef<Unsubscribe | null>(null);

  const parseHabitData = (docSnap: any): Habit => {
    const data = docSnap.data();
    const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : (data.createdAt || new Date().toISOString());
    return {
      id: docSnap.id,
      userId: data.userId,
      name: data.name,
      icon: data.icon,
      color: data.color,
      goalId: data.goalId,
      createdAt: createdAt,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : (data.updatedAt || createdAt),
    };
  };

  const parseHabitLogData = (docSnap: any): HabitLog => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      userId: data.userId,
      habitId: data.habitId,
      date: data.date, 
      completed: data.completed,
      notes: data.notes,
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : data.createdAt,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : data.updatedAt,
    };
  };

  useEffect(() => {
    if (unsubscribeHabitsRef.current) {
      unsubscribeHabitsRef.current();
      unsubscribeHabitsRef.current = null;
    }

    if (!currentUser?.uid || isLoadingSettings || (userSettings && userSettings.enableHabits === false)) {
      setHabits([]);
      setHabitLogs([]); 
      setIsLoadingHabits(false);
      setIsLoadingLogs(false);
      return;
    }
    setIsLoadingHabits(true);
    const habitsCollectionRef = collection(db, "habits");
    const q = query(
      habitsCollectionRef,
      where("userId", "==", currentUser.uid),
      orderBy("createdAt", "asc") 
    );
    
    unsubscribeHabitsRef.current = onSnapshot(q, (querySnapshot) => {
      const userHabits: Habit[] = [];
      querySnapshot.forEach((docSnap) => {
        userHabits.push(parseHabitData(docSnap));
      });
      setHabits(userHabits);
      setIsLoadingHabits(false);
    }, (error) => {
      console.error("Error fetching habits with onSnapshot:", error);
      toast({ title: t('errorFetchingHabitsTitle'), description: t('errorFetchingHabitsDesc'), variant: "destructive" });
      setIsLoadingHabits(false);
    });

    return () => {
      if (unsubscribeHabitsRef.current) {
        unsubscribeHabitsRef.current();
      }
    };
  }, [currentUser?.uid, t, toast, userSettings, isLoadingSettings]); 

  const addHabit = useCallback(async (habitData: NewHabitData): Promise<string | null> => {
    if (!currentUser || (userSettings && userSettings.enableHabits === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInHabit'), variant: "destructive" });
      return null;
    }
    
    try {
      const payloadForFirestore = {
        userId: currentUser.uid,
        name: habitData.name,
        icon: habitData.icon || null,
        color: habitData.color || null,
        goalId: habitData.goalId || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, "habits"), payloadForFirestore);
      
      const description = interpolate(t('habitAddedSuccessDesc'), { habitName: habitData.name });
      toast({ title: t('habitAddedSuccessTitle'), description });
      return docRef.id;
    } catch (error) {
      console.error("Error adding habit to Firestore:", error);
      toast({ title: t('errorAddingHabitTitle'), description: t('errorAddingHabitDesc'), variant: "destructive" });
      return null;
    }
  }, [currentUser, toast, t, userSettings]);

  const updateHabit = async (habitId: string, habitData: Partial<Omit<Habit, "id" | "userId" | "createdAt" | "updatedAt">>) => {
    if (!currentUser || (userSettings && userSettings.enableHabits === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInHabit'), variant: "destructive" });
      return;
    }
    const dataToUpdate = { ...habitData };
    if (dataToUpdate.hasOwnProperty('goalId')) {
      dataToUpdate.goalId = dataToUpdate.goalId || null;
    }

    try {
      const habitDocRef = doc(db, "habits", habitId);
      await updateDoc(habitDocRef, { ...dataToUpdate, updatedAt: serverTimestamp() });
      toast({ title: t('habitUpdatedSuccessTitle'), description: t('habitUpdatedSuccessDesc') });
    } catch (error) {
      console.error("Error updating habit in Firestore:", error);
      toast({ title: t('errorUpdatingHabitTitle'), description: t('errorUpdatingHabitDesc'), variant: "destructive" });
    }
  };

  const deleteHabit = async (habitId: string) => {
    if (!currentUser || (userSettings && userSettings.enableHabits === false)) {
        toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInHabit'), variant: "destructive" });
        return;
    }
        
    try {
        const habitDocRef = doc(db, "habits", habitId);
        await deleteDoc(habitDocRef);
        
        const logsCollectionRef = collection(db, "habitLogs");
        const q = query(logsCollectionRef, where("userId", "==", currentUser.uid), where("habitId", "==", habitId));
        const logsSnapshot = await getDocs(q); 
        const batch = writeBatch(db);
        logsSnapshot.forEach(logDoc => {
            batch.delete(logDoc.ref);
        });
        await batch.commit();

        setHabitLogs(prevLogs => prevLogs.filter(log => log.habitId !== habitId));
        toast({ title: t('habitDeletedSuccessTitle'), description: t('habitDeletedSuccessDesc') });
    } catch (error) {
        console.error("Error deleting habit and its logs from Firestore:", error);
        toast({ title: t('errorDeletingHabitTitle'), description: t('errorDeletingHabitDesc'), variant: "destructive" });
    }
  };

  const fetchHabitLogsForDay = useCallback(async (date: string) => { 
    if (!currentUser?.uid || (userSettings && userSettings.enableHabits === false)) {
      setHabitLogs([]); 
      setIsLoadingLogs(false);
      return;
    }
    setIsLoadingLogs(true);
    try {
      const logsCollectionRef = collection(db, "habitLogs");
      const q = query(
        logsCollectionRef,
        where("userId", "==", currentUser.uid),
        where("date", "==", date)
      );
      const querySnapshot = await getDocs(q); 
      const dayLogs: HabitLog[] = [];
      querySnapshot.forEach((docSnap) => {
        dayLogs.push(parseHabitLogData(docSnap));
      });
      
      setHabitLogs(prevLogs => {
        const otherDayLogs = prevLogs.filter(log => log.date !== date);
        return [...otherDayLogs, ...dayLogs];
      });
    } catch (error) {
      console.error(`Error fetching habit logs for date ${date}:`, error);
      toast({ title: t('errorFetchingHabitLogsTitle'), description: t('errorFetchingHabitLogsDesc'), variant: "destructive" });
    } finally {
      setIsLoadingLogs(false);
    }
  }, [currentUser?.uid, t, toast, userSettings]);

  const logHabit = useCallback(async (habitId: string, date: string, completed: boolean, notes?: string): Promise<string | null> => {
    if (!currentUser || (userSettings && userSettings.enableHabits === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInHabitLog'), variant: "destructive" });
      return null;
    }
  
    let optimisticLogId = `temp-${uuidv4()}`;
  
    // Perform optimistic update using functional form of setState to avoid dependency
    setHabitLogs(prevLogs => {
      const existingLogIndex = prevLogs.findIndex(log => log.habitId === habitId && log.date === date);
      if (existingLogIndex > -1) {
        optimisticLogId = prevLogs[existingLogIndex].id;
        const updatedLog = { ...prevLogs[existingLogIndex], completed, notes: notes !== undefined ? notes : prevLogs[existingLogIndex].notes };
        return prevLogs.map((log, index) => index === existingLogIndex ? updatedLog : log);
      } else {
        const newLogForUI: HabitLog = {
          id: optimisticLogId,
          userId: currentUser.uid,
          habitId,
          date,
          completed,
          notes,
        };
        return [...prevLogs, newLogForUI];
      }
    });
  
    try {
      const logsCollectionRef = collection(db, "habitLogs");
      const q = query(
        logsCollectionRef,
        where("userId", "==", currentUser.uid),
        where("habitId", "==", habitId),
        where("date", "==", date),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
  
      const logPayload: Partial<NewHabitLogData & { updatedAt: any, createdAt?: any }> = {
        userId: currentUser.uid,
        habitId,
        date,
        completed,
        updatedAt: serverTimestamp(),
      };
      if (notes !== undefined) logPayload.notes = notes;
  
      let finalLogId = optimisticLogId;
  
      if (!querySnapshot.empty) {
        const docRef = querySnapshot.docs[0].ref;
        await updateDoc(docRef, logPayload);
        finalLogId = docRef.id;
      } else {
        logPayload.createdAt = serverTimestamp();
        const docRef = await addDoc(logsCollectionRef, logPayload);
        finalLogId = docRef.id;
      }
  
      // Final state update to replace temp ID with real one
      setHabitLogs(prev => prev.map(log => log.id === optimisticLogId ? { ...log, id: finalLogId } : log));
      return finalLogId;
    } catch (error) {
      console.error("Error logging habit:", error);
      toast({ title: t('errorLoggingHabitTitle'), description: t('errorLoggingHabitDesc'), variant: "destructive" });
      // Revert optimistic update on error by refetching
      fetchHabitLogsForDay(date);
      return null;
    }
  }, [currentUser, t, toast, fetchHabitLogsForDay, userSettings]);

  const getHabitLog = useCallback((habitId: string, date: string): HabitLog | undefined => {
    return habitLogs.find(log => log.habitId === habitId && log.date === date);
  }, [habitLogs]);


  return (
    <HabitContext.Provider value={{ 
        habits, 
        isLoadingHabits, 
        addHabit, 
        updateHabit, 
        deleteHabit,
        habitLogs,
        isLoadingLogs,
        fetchHabitLogsForDay,
        logHabit,
        getHabitLog
    }}>
      {children}
    </HabitContext.Provider>
  );
};

export const useHabits = () => {
  const context = useContext(HabitContext);
  if (context === undefined) {
    throw new Error("useHabits must be used within a HabitProvider");
  }
  return context;
};
