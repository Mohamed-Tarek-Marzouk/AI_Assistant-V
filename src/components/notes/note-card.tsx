
"use client";

import type { Note } from "@/types";
import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit3, Trash2, CalendarCheck, CalendarClock, Tag } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (noteId: string) => void;
}

const MAX_CONTENT_SNIPPET_LENGTH = 150;

export function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
  const { t } = useLanguage();
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const handleEdit = () => {
    onEdit(note);
  };

  const handleDeleteRequest = () => {
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    onDelete(note.id);
    setIsDeleteConfirmOpen(false);
  };

  const contentSnippet = note.content.length > MAX_CONTENT_SNIPPET_LENGTH
    ? `${note.content.substring(0, MAX_CONTENT_SNIPPET_LENGTH)}...`
    : note.content;

  return (
    <>
      <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col h-full">
        <CardHeader>
          <CardTitle className="text-lg font-headline">{note.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 flex-grow">
          <p className="text-sm text-muted-foreground whitespace-pre-wrap break-words">
            {contentSnippet}
          </p>
          {note.tags && note.tags.length > 0 && (
            <div className="mt-2 pt-2 border-t border-border/50">
              <div className="flex items-center text-xs text-muted-foreground mb-1">
                <Tag className="me-1.5 h-3.5 w-3.5" />
                <span>{t('noteCardTagsLabel', "Tags")}:</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {note.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs px-1.5 py-0.5">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-auto pt-3 border-t gap-2 sm:gap-4">
          <div className="text-xs text-muted-foreground space-y-1 sm:space-y-0">
            <div className="flex items-center">
                <CalendarCheck className="me-1.5 h-3.5 w-3.5" />
                <span>{t('noteCardCreatedAtLabel', "Created")}: {format(parseISO(note.createdAt), "PPP p")}</span>
            </div>
            <div className="flex items-center">
                <CalendarClock className="me-1.5 h-3.5 w-3.5" />
                <span>{t('noteCardUpdatedAtLabel', "Updated")}: {format(parseISO(note.updatedAt), "PPP p")}</span>
            </div>
          </div>
          <div className="flex space-x-1 self-end sm:self-center">
            <Button variant="ghost" size="icon" onClick={handleEdit} aria-label={t('noteCardEditAriaLabel', `Edit note ${note.title}`)}>
              <Edit3 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleDeleteRequest} aria-label={t('noteCardDeleteAriaLabel', `Delete note ${note.title}`)} className="text-destructive hover:text-destructive/90">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardFooter>
      </Card>

      <AlertDialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('noteCardDeleteConfirmTitle', "Confirm Delete Note")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('noteCardDeleteConfirmDesc', "Are you sure you want to delete this note? This action cannot be undone.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancelBtn', "Cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              {t('deleteBtn', "Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
