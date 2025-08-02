
"use client";

import type { Note } from "@/types";
import React from "react";
import { NoteCard } from "./note-card";
import { useLanguage } from "@/contexts/language-context";
import { NotebookText } from "lucide-react"; // Or StickyNote, FileText etc.

interface NoteListProps {
  notes: Note[];
  onEditNote: (note: Note) => void;
  onDeleteNote: (noteId: string) => void;
}

export function NoteList({ notes, onEditNote, onDeleteNote }: NoteListProps) {
  const { t, isLoadingTranslations } = useLanguage();

  if (isLoadingTranslations) {
    return (
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-48 bg-muted animate-pulse rounded-lg"></div>
        ))}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="mt-8 text-center py-10 border-2 border-dashed rounded-lg">
        <NotebookText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-xl font-semibold font-headline mb-2">{t('noNotesYetTitle', "No Notes Yet")}</h3>
        <p className="text-muted-foreground">{t('noNotesYetDescription', "Click 'Add Note' to create your first note and capture your thoughts.")}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          onEdit={onEditNote}
          onDelete={onDeleteNote}
        />
      ))}
    </div>
  );
}
