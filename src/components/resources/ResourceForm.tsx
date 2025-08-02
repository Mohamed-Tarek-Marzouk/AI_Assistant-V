
"use client";

import type { Resource, ResourceType } from "@/types";
import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/contexts/language-context";
import { Loader2 } from "lucide-react";

const resourceTypes: ResourceType[] = ["video", "document", "app", "note", "other"];

// Basic URL validation regex
const urlRegex = /^(ftp|http|https):\/\/[^ "]+$/;

const getResourceSchema = (t: Function) => z.object({
  title: z.string().min(1, { message: t('resourceFormValidationTitleRequired', "Title is required.") }).max(100, { message: t('resourceFormValidationTitleMaxLen', "Title cannot exceed 100 characters.") }),
  url: z.string()
    .min(1, { message: t('resourceFormValidationUrlRequired', "URL is required.") })
    .regex(urlRegex, { message: t('resourceFormValidationUrlInvalid', "Please enter a valid URL (e.g., https://example.com).") })
    .max(500, { message: t('resourceFormValidationUrlMaxLen', "URL cannot exceed 500 characters.") }),
  type: z.enum(resourceTypes, { errorMap: () => ({ message: t('resourceFormValidationTypeRequired', "Please select a resource type.") }) }),
});

export type ResourceFormData = z.infer<ReturnType<typeof getResourceSchema>>;

interface ResourceFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ResourceFormData) => Promise<void> | void;
  initialData?: Partial<ResourceFormData & { id?: string }>; // id is for editing context
  isSubmitting?: boolean;
}

export function ResourceForm({ isOpen, onClose, onSubmit, initialData, isSubmitting = false }: ResourceFormProps) {
  const { t } = useLanguage();
  const resourceSchema = getResourceSchema(t);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResourceFormData>({
    resolver: zodResolver(resourceSchema),
    defaultValues: {
      title: "",
      url: "",
      type: "other",
      ...initialData,
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        title: initialData?.title || "",
        url: initialData?.url || "",
        type: initialData?.type || "other",
      });
    }
  }, [initialData, reset, isOpen]);

  const handleFormSubmit = async (data: ResourceFormData) => {
    await onSubmit(data);
    // onClose will be called by the parent component after submission logic
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline">
            {initialData?.id ? t('resourceFormEditTitle', "Edit Resource") : t('resourceFormAddTitle', "Add New Resource")}
          </DialogTitle>
          <DialogDescription>
            {initialData?.id ? t('resourceFormEditDesc', "Update the details of your resource.") : t('resourceFormAddDesc', "Fill in the details for your new resource link.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
          <div>
            <Label htmlFor="resource-title">{t('resourceFormTitleLabel', "Title")}</Label>
            <Input id="resource-title" {...register("title")} placeholder={t('resourceFormTitlePlaceholder', "e.g., Project Documentation")} aria-label={t('resourceFormTitleAriaLabel', "Resource title")} />
            {errors.title && <p className="text-sm text-destructive mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <Label htmlFor="resource-url">{t('resourceFormUrlLabel', "URL")}</Label>
            <Input id="resource-url" {...register("url")} placeholder={t('resourceFormUrlPlaceholder', "https://example.com/resource")} aria-label={t('resourceFormUrlAriaLabel', "Resource URL")} />
            {errors.url && <p className="text-sm text-destructive mt-1">{errors.url.message}</p>}
          </div>

          <div>
            <Label htmlFor="resource-type">{t('resourceFormTypeLabel', "Type")}</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger id="resource-type" aria-label={t('resourceFormTypeAriaLabel', "Resource type")}>
                    <SelectValue placeholder={t('resourceFormTypePlaceholder', "Select resource type")} />
                  </SelectTrigger>
                  <SelectContent>
                    {resourceTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(`resourceType_${type}`, type.charAt(0).toUpperCase() + type.slice(1))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.type && <p className="text-sm text-destructive mt-1">{errors.type.message}</p>}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>{t('cancelBtn', "Cancel")}</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
              {initialData?.id ? t('saveChangesBtn', "Save Changes") : t('addResourceButton', "Add Resource")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

