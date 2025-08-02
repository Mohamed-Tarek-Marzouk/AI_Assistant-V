
"use client";

import type { Note, NewNoteData } from "@/types";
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
  type Unsubscribe, 
} from "firebase/firestore";
import { useAuth } from "./auth-context";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "./language-context";
import { v4 as uuidv4 } from 'uuid';
import { useUserSettings } from "./user-settings-context";

interface NotesContextType {
  notes: Note[];
  isLoadingNotes: boolean;
  addNote: (noteData: NewNoteData) => Promise<string | null>;
  updateNote: (noteId: string, noteData: Partial<Omit<Note, "id" | "userId" | "createdAt">>) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
  getNoteById: (noteId: string) => Note | undefined;
}

const NotesContext = createContext<NotesContextType | undefined>(undefined);

export const NotesProvider = ({ children }: { children: ReactNode }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(true);
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();
  const unsubscribeNotesRef = useRef<Unsubscribe | null>(null);

  const parseNoteData = (docSnap: any): Note => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      userId: data.userId,
      title: data.title,
      content: data.content,
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : (data.createdAt || new Date().toISOString()),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : (data.updatedAt || new Date().toISOString()),
      tags: data.tags || [],
    };
  };

  useEffect(() => {
    if (unsubscribeNotesRef.current) {
      unsubscribeNotesRef.current();
      unsubscribeNotesRef.current = null;
    }

    if (!currentUser?.uid || isLoadingSettings || (userSettings && userSettings.enableNotes === false)) {
      setNotes([]);
      setIsLoadingNotes(false);
      return;
    }
    setIsLoadingNotes(true);
    const notesCollectionRef = collection(db, "notes");
    const q = query(
      notesCollectionRef,
      where("userId", "==", currentUser.uid),
      orderBy("updatedAt", "desc")
    );
    
    unsubscribeNotesRef.current = onSnapshot(q, (querySnapshot) => {
      const userNotes: Note[] = [];
      querySnapshot.forEach((docSnap) => {
        userNotes.push(parseNoteData(docSnap));
      });
      setNotes(userNotes);
      setIsLoadingNotes(false);
    }, (error) => {
      console.error("Error fetching notes with onSnapshot:", error); 
      toast({ title: t('errorFetchingNotesTitle'), description: t('errorFetchingNotesDesc'), variant: "destructive" });
      setIsLoadingNotes(false);
    });

    return () => {
      if (unsubscribeNotesRef.current) {
        unsubscribeNotesRef.current();
      }
    };
  }, [currentUser?.uid, t, toast, userSettings, isLoadingSettings]); 

  const addNote = useCallback(async (noteData: NewNoteData): Promise<string | null> => {
    if (!currentUser || (userSettings && userSettings.enableNotes === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInNote'), variant: "destructive" });
      return null;
    }
    
    try {
      const payloadForFirestore = {
        userId: currentUser.uid,
        title: noteData.title,
        content: noteData.content,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        tags: noteData.tags || [],
      };
      const docRef = await addDoc(collection(db, "notes"), payloadForFirestore);
      toast({ title: t('noteAddedSuccessTitle'), description: t('noteAddedSuccessDesc') });
      return docRef.id;
    } catch (error) {
      console.error("Error adding note to Firestore:", error);
      toast({ title: t('errorAddingNoteTitle'), description: t('errorAddingNoteDesc'), variant: "destructive" });
      return null;
    }
  }, [currentUser, toast, t, userSettings]);

  const updateNote = useCallback(async (noteId: string, noteData: Partial<Omit<Note, "id" | "userId" | "createdAt">>) => {
    if (!currentUser || (userSettings && userSettings.enableNotes === false)) return;
    try {
      const noteDocRef = doc(db, "notes", noteId);
      const dataToUpdate = {
        ...noteData,
        updatedAt: serverTimestamp(),
      };
      await updateDoc(noteDocRef, dataToUpdate);
      toast({ title: t('noteUpdatedSuccessTitle'), description: t('noteUpdatedSuccessDesc') });
    } catch (error) {
      console.error("Error updating note in Firestore:", error);
      toast({ title: t('errorUpdatingNoteTitle'), description: t('errorUpdatingNoteDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, userSettings]);

  const deleteNote = useCallback(async (noteId: string) => {
    if (!currentUser || (userSettings && userSettings.enableNotes === false)) return;
    try {
      const noteDocRef = doc(db, "notes", noteId);
      await deleteDoc(noteDocRef);
      toast({ title: t('noteDeletedSuccessTitle'), description: t('noteDeletedSuccessDesc') });
    } catch (error) {
      console.error("Error deleting note from Firestore:", error);
      toast({ title: t('errorDeletingNoteTitle'), description: t('errorDeletingNoteDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, userSettings]);

  const getNoteById = useCallback((noteId: string): Note | undefined => {
    return notes.find(note => note.id === noteId);
  }, [notes]);

  return (
    <NotesContext.Provider value={{ notes, isLoadingNotes, addNote, updateNote, deleteNote, getNoteById }}>
      {children}
    </NotesContext.Provider>
  );
};

export const useNotes = () => {
  const context = useContext(NotesContext);
  if (context === undefined) {
    throw new Error("useNotes must be used within a NotesProvider");
  }
  return context;
};
