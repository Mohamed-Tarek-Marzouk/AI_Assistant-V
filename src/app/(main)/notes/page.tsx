
"use client";

import React, { useState, useCallback } from "react";
import { useNotes } from "@/contexts/notes-context";
import type { Note, NewNoteData } from "@/types";
import { NoteList } from "@/components/notes/note-list";
import { NoteFormModal, type NoteFormData } from "@/components/notes/note-form-modal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PlusCircle, NotebookText } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useUserSettings } from "@/contexts/user-settings-context";
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";

export default function NotesPage() {
  const { notes, addNote, updateNote, deleteNote, isLoadingNotes } = useNotes();
  const { t, isLoadingTranslations } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [noteToEdit, setNoteToEdit] = useState<Note | null>(null);
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  const handleOpenModal = useCallback((note?: Note) => {
    setNoteToEdit(note || null);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setNoteToEdit(null);
  }, []);

  const handleFormSubmit = useCallback(async (data: NoteFormData) => {
    setIsSubmittingNote(true);
    const noteData: NewNoteData = { 
        title: data.title,
        content: data.content,
        tags: data.tags 
    };

    if (noteToEdit) {
      await updateNote(noteToEdit.id, noteData);
    } else {
      await addNote(noteData);
    }
    setIsSubmittingNote(false);
    handleCloseModal();
  }, [noteToEdit, addNote, updateNote, handleCloseModal]);

  if (isLoadingTranslations || isLoadingSettings || (userSettings?.enableNotes && isLoadingNotes)) {
    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <NotebookText className="h-8 w-8 text-primary" />
            <Skeleton className="h-10 w-48" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}
        </div>
      </div>
    );
  }

  if (!userSettings?.enableNotes) {
    return <FeatureDisabledMessage featureNameKey="featureNotesDisabledName" defaultFeatureName="Notes" />;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
           <NotebookText className="h-8 w-8 text-primary" />
           <h1 className="text-3xl font-bold font-headline tracking-tight">{t('notesPageTitle', 'My Notes')}</h1>
        </div>
        <Button onClick={() => handleOpenModal()}>
          <PlusCircle className="me-2 h-4 w-4" />
          {t('addNoteButton', 'Add Note')}
        </Button>
      </div>
      
      <p className="text-muted-foreground">
        {t('notesPageSubtitle', "Capture your ideas, thoughts, and reminders. All your notes are saved and synced.")}
      </p>

      <NoteList
        notes={notes}
        onEditNote={handleOpenModal}
        onDeleteNote={deleteNote}
      />

      <NoteFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleFormSubmit}
        initialData={noteToEdit || undefined}
        isSubmitting={isSubmittingNote}
      />
    </div>
  );
}
