
"use client";

import type { NewNoteData } from "@/types";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/language-context";
import { Loader2 } from "lucide-react";

const getNoteSchema = (t: Function) => z.object({
  title: z.string().min(1, { message: t('noteFormValidationTitleRequired', "Title is required.") }).max(200, { message: t('noteFormValidationTitleMaxLen', "Title cannot exceed 200 characters.") }),
  content: z.string().min(1, { message: t('noteFormValidationContentRequired', "Content is required.") }).max(10000, { message: t('noteFormValidationContentMaxLen', "Content cannot exceed 10,000 characters.") }),
  tagsString: z.string().optional(), 
});

type NoteFormInternalData = z.infer<ReturnType<typeof getNoteSchema>>;

export type NoteFormData = Omit<NewNoteData, 'tags'> & { tags?: string[] };


interface NoteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: NoteFormData) => Promise<void> | void;
  initialData?: Partial<NewNoteData & { id?: string }>; 
  isSubmitting?: boolean;
}

export function NoteFormModal({ isOpen, onClose, onSubmit, initialData, isSubmitting = false }: NoteFormModalProps) {
  const { t } = useLanguage();
  const noteSchema = getNoteSchema(t);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoteFormInternalData>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: "",
      content: "",
      tagsString: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        title: initialData?.title || "",
        content: initialData?.content || "",
        tagsString: initialData?.tags?.join(', ') || "", 
      });
    }
  }, [initialData, reset, isOpen]);

  const handleFormSubmit = async (data: NoteFormInternalData) => {
    const tagsArray = data.tagsString
      ? data.tagsString.split(',').map(tag => tag.trim()).filter(tag => tag !== '')
      : [];
    
    const finalData: NoteFormData = {
      title: data.title,
      content: data.content,
      tags: tagsArray,
    };
    await onSubmit(finalData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-headline">
            {initialData?.id ? t('editNoteModalTitle', "Edit Note") : t('addNoteModalTitle', "Add New Note")}
          </DialogTitle>
          <DialogDescription>
            {initialData?.id ? t('editNoteModalDesc', "Update your note details.") : t('addNoteModalDesc', "Create a new note to capture your thoughts.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
          <div>
            <Label htmlFor="note-title">{t('noteFormTitleLabel', "Title")}</Label>
            <Input id="note-title" {...register("title")} placeholder={t('noteFormTitlePlaceholder', "e.g., My Brilliant Idea")} />
            {errors.title && <p className="text-sm text-destructive mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <Label htmlFor="note-content">{t('noteFormContentLabel', "Content")}</Label>
            <Textarea
              id="note-content"
              {...register("content")}
              placeholder={t('noteFormContentPlaceholder', "Jot down your thoughts here...")}
              className="min-h-[150px]"
              aria-label={t('noteFormContentAriaLabel', 'Note content')}
            />
            {errors.content && <p className="text-sm text-destructive mt-1">{errors.content.message}</p>}
          </div>

          <div>
            <Label htmlFor="note-tags">{t('noteFormTagsLabel', "Tags (comma-separated)")}</Label>
            <Input 
              id="note-tags" 
              {...register("tagsString")} 
              placeholder={t('noteFormTagsPlaceholder', "e.g., work, idea, important")} 
            />
          </div>


          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>{t('cancelBtn', "Cancel")}</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {initialData?.id ? t('savingButtonText', 'Saving...') : t('addingButtonText', 'Adding Note...')}
                </>
              ) : (
                initialData?.id ? t('saveChangesBtn', "Save Changes") : t('addNoteButton', "Add Note")
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
