
"use client";

import type { JournalEntry, NewJournalEntryData } from "@/types";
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
  Timestamp,
  limit,
  getDocs,
  type Unsubscribe,
} from "firebase/firestore";
import { useAuth } from "./auth-context";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "./language-context";
import { useUserSettings } from "./user-settings-context"; // Import useUserSettings

interface JournalContextType {
  journalEntries: JournalEntry[];
  isLoadingEntries: boolean;
  addJournalEntry: (entryData: NewJournalEntryData) => Promise<string | null>;
  updateJournalEntry: (entryId: string, entryData: Partial<Omit<JournalEntry, "id" | "userId" | "createdAt">>) => Promise<void>;
  deleteJournalEntry: (entryId: string) => Promise<void>;
  getJournalEntryByDate: (date: string) => Promise<JournalEntry | null>;
  isJournalingEnabled: boolean; // Expose the enabled status
}

const JournalContext = createContext<JournalContextType | undefined>(undefined);

export const JournalProvider = ({ children }: { children: ReactNode }) => {
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [isLoadingEntries, setIsLoadingEntries] = useState(true);
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { settings, isLoadingSettings } = useUserSettings(); // Get user settings
  const unsubscribeJournalRef = useRef<Unsubscribe | null>(null);

  const isJournalingEnabled = settings?.enableJournaling ?? true; // Default to true if settings not loaded or prop undefined

  const parseJournalEntryData = (docSnap: any): JournalEntry => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      userId: data.userId,
      date: data.date, 
      content: data.content,
      aiQuestion: data.aiQuestion,
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : (data.createdAt || new Date().toISOString()),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : (data.updatedAt || new Date().toISOString()),
    };
  };

  useEffect(() => {
    if (unsubscribeJournalRef.current) {
      unsubscribeJournalRef.current();
      unsubscribeJournalRef.current = null;
    }

    if (!currentUser?.uid || isLoadingSettings || !isJournalingEnabled) {
      setJournalEntries([]);
      setIsLoadingEntries(false);
      return;
    }

    setIsLoadingEntries(true);
    const entriesCollectionRef = collection(db, "journalEntries");
    const q = query(
      entriesCollectionRef,
      where("userId", "==", currentUser.uid),
      orderBy("date", "desc"),
      limit(30)
    );
    
    unsubscribeJournalRef.current = onSnapshot(q, (querySnapshot) => {
      const userEntries: JournalEntry[] = [];
      querySnapshot.forEach((docSnap) => {
        userEntries.push(parseJournalEntryData(docSnap));
      });
      setJournalEntries(userEntries);
      setIsLoadingEntries(false);
    }, (error) => {
      console.error("Error fetching journal entries with onSnapshot:", error);
      toast({ title: t('errorFetchingJournalEntriesTitle'), description: t('errorFetchingJournalEntriesDesc'), variant: "destructive" });
      setIsLoadingEntries(false);
    });
    
    return () => {
      if (unsubscribeJournalRef.current) {
        unsubscribeJournalRef.current();
      }
    };
  }, [currentUser?.uid, t, toast, isLoadingSettings, isJournalingEnabled]);

  const getJournalEntryByDate = useCallback(async (date: string): Promise<JournalEntry | null> => {
    if (!currentUser?.uid || !isJournalingEnabled) return null;
    
    const localEntry = journalEntries.find(entry => entry.date === date && entry.userId === currentUser.uid);
    if (localEntry) return localEntry;

    try {
      const entriesCollectionRef = collection(db, "journalEntries");
      const q = query(
        entriesCollectionRef,
        where("userId", "==", currentUser.uid),
        where("date", "==", date),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const docSnap = querySnapshot.docs[0];
        const fetchedEntry = parseJournalEntryData(docSnap);
        
        setJournalEntries(prev => {
            if (!prev.find(e => e.id === fetchedEntry.id)) {
                return [...prev, fetchedEntry].sort((a,b) => {
                    const dateComparison = new Date(b.date).getTime() - new Date(a.date).getTime();
                    if (dateComparison !== 0) return dateComparison;
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                });
            }
            return prev;
        });
        return fetchedEntry;
      }
      return null;
    } catch (error: any) {
      console.error(`Error fetching journal entry for date ${date}:`, error);
      let descKey = 'errorFetchingSingleJournalEntryDesc';
      if (error.code === 'unavailable') { 
        descKey = 'errorFetchingJournalEntryOfflineDesc';
      }
      toast({ title: t('errorFetchingJournalEntryTitle'), description: t(descKey), variant: "destructive" });
      return null;
    }
  }, [currentUser?.uid, journalEntries, toast, t, isJournalingEnabled]);


  const addJournalEntry = useCallback(async (entryData: NewJournalEntryData): Promise<string | null> => {
    if (!currentUser || !isJournalingEnabled) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInJournal'), variant: "destructive" });
      return null;
    }
    
    try {
      const payloadForFirestore = {
        userId: currentUser.uid,
        date: entryData.date,
        content: entryData.content,
        aiQuestion: entryData.aiQuestion || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, "journalEntries"), payloadForFirestore);
      toast({ title: t('journalEntryAddedSuccessTitle'), description: t('journalEntryAddedSuccessDesc') });
      return docRef.id;
    } catch (error) {
      console.error("Error adding journal entry to Firestore:", error);
      toast({ title: t('errorAddingJournalEntryTitle'), description: t('errorAddingJournalEntryDesc'), variant: "destructive" });
      return null;
    }
  }, [currentUser, toast, t, isJournalingEnabled]);

  const updateJournalEntry = useCallback(async (entryId: string, entryData: Partial<Omit<JournalEntry, "id" | "userId" | "createdAt">>) => {
    if (!currentUser || !isJournalingEnabled) return;
    try {
      const entryDocRef = doc(db, "journalEntries", entryId);
      const dataToUpdateFirebase = {
        ...entryData,
        updatedAt: serverTimestamp(),
      };
      await updateDoc(entryDocRef, dataToUpdateFirebase);
      toast({ title: t('journalEntryUpdatedSuccessTitle'), description: t('journalEntryUpdatedSuccessDesc') });
    } catch (error) {
      console.error("Error updating journal entry in Firestore:", error);
      toast({ title: t('errorUpdatingJournalEntryTitle'), description: t('errorUpdatingJournalEntryDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, isJournalingEnabled]);

  const deleteJournalEntry = useCallback(async (entryId: string) => {
    if (!currentUser || !isJournalingEnabled) return;
    try {
      const entryDocRef = doc(db, "journalEntries", entryId);
      await deleteDoc(entryDocRef);
      toast({ title: t('journalEntryDeletedSuccessTitle'), description: t('journalEntryDeletedSuccessDesc') });
    } catch (error) {
      console.error("Error deleting journal entry from Firestore:", error);
      toast({ title: t('errorDeletingJournalEntryTitle'), description: t('errorDeletingJournalEntryDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, isJournalingEnabled]);

  return (
    <JournalContext.Provider value={{ 
        journalEntries, 
        isLoadingEntries, 
        addJournalEntry, 
        updateJournalEntry, 
        deleteJournalEntry,
        getJournalEntryByDate,
        isJournalingEnabled 
    }}>
      {children}
    </JournalContext.Provider>
  );
};

export const useJournal = () => {
  const context = useContext(JournalContext);
  if (context === undefined) {
    throw new Error("useJournal must be used within a JournalProvider");
  }
  return context;
};
