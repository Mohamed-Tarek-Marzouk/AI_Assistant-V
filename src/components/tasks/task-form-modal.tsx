
"use client";

import type { Task, Priority, TaskStatus } from "@/types";
import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import { PrioritySelect } from "./priority-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // For Status
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";
import { useNotifications } from "@/hooks/use-notifications"; // Import the new hook

const taskStatuses: TaskStatus[] = ["todo", "inprogress", "done"];
const reminderOptions = [
  { labelKey: 'reminder_none', value: -1 },
  { labelKey: 'reminder_at_time', value: 0 },
  { labelKey: 'reminder_5_min_before', value: 5 },
  { labelKey: 'reminder_15_min_before', value: 15 },
  { labelKey: 'reminder_30_min_before', value: 30 },
  { labelKey: 'reminder_1_hour_before', value: 60 },
  { labelKey: 'reminder_1_day_before', value: 1440 },
];

const getTaskSchema = (t: Function) => z.object({
  title: z.string().min(1, { message: t('taskValidationTitleRequired', "Title is required") }).max(200, { message: t('taskValidationTitleMaxLen', "Title cannot exceed 200 characters.") }),
  description: z.string().max(1000, { message: t('taskValidationDescMaxLen', "Description cannot exceed 1000 characters.") }).optional(),
  notes: z.string().max(2000, { message: t('taskValidationNotesMaxLen', "Notes cannot exceed 2000 characters.") }).optional(),
  priority: z.enum(["High", "Medium", "Low"], { errorMap: () => ({ message: t('taskValidationPriorityRequired', "Priority is required.")}) }),
  status: z.enum(taskStatuses, { errorMap: () => ({ message: t('taskValidationStatusRequired', "Status is required.") }) }),
  dueDate: z.date().optional(),
  startTime: z.string().optional().refine(val => !val || /^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/.test(val), { message: "Invalid time format (HH:mm)"}),
  endTime: z.string().optional().refine(val => !val || /^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/.test(val), { message: "Invalid time format (HH:mm)"}),
  reminderOffset: z.coerce.number().optional(),
  completed: z.boolean().optional(),
}).refine(data => {
  if (data.startTime && data.endTime) {
    const [startH, startM] = data.startTime.split(':').map(Number);
    const [endH, endM] = data.endTime.split(':').map(Number);
    const startTotalMinutes = startH * 60 + startM;
    const endTotalMinutes = endH * 60 + endM;
    return endTotalMinutes > startTotalMinutes;
  }
  return true;
}, {
  message: t('taskValidationEndTimeBeforeStart', "End time must be after start time."),
  path: ["endTime"],
});

export type TaskFormData = z.infer<ReturnType<typeof getTaskSchema>>;

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TaskFormData) => void;
  taskToEdit?: Task | null;
}

const safeFormatTime = (timeValue?: string): string => {
    if (!timeValue) return "";
    try {
        // If it's a full ISO string, parse and format it
        return format(parseISO(timeValue), "HH:mm");
    } catch (e) {
        // If it fails, it might already be in HH:mm format
        if (typeof timeValue === 'string' && /^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/.test(timeValue)) {
            return timeValue;
        }
        console.warn(`Could not format time: ${timeValue}`);
        return "";
    }
};


export function TaskFormModal({ isOpen, onClose, onSubmit, taskToEdit }: TaskFormModalProps) {
  const { t } = useLanguage();
  const { requestNotificationPermission } = useNotifications(); // Use the hook
  const taskSchema = getTaskSchema(t);
  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      notes: "", 
      priority: "Medium",
      status: "todo", 
      completed: false,
      startTime: "",
      endTime: "",
      reminderOffset: -1,
    },
  });

  const dueDateValue = watch("dueDate");

  useEffect(() => {
    if (isOpen) { 
      if (taskToEdit) {
        reset({
          title: taskToEdit.title,
          description: taskToEdit.description || "",
          notes: taskToEdit.notes || "", 
          priority: taskToEdit.priority,
          status: taskToEdit.status || "todo",
          dueDate: taskToEdit.dueDate ? parseISO(taskToEdit.dueDate) : undefined,
          startTime: safeFormatTime(taskToEdit.startTime),
          endTime: safeFormatTime(taskToEdit.endTime),
          reminderOffset: taskToEdit.reminderOffset ?? -1,
          completed: taskToEdit.completed,
        });
      } else {
        reset({
          title: "",
          description: "",
          notes: "",
          priority: "Medium",
          status: "todo",
          dueDate: undefined,
          startTime: "",
          endTime: "",
          reminderOffset: -1,
          completed: false,
        });
      }
    }
  }, [taskToEdit, reset, isOpen]);

  const handleFormSubmit = (data: TaskFormData) => {
    let finalData = { ...data };
    if (data.status === 'done') {
      finalData.completed = true;
    }
    // Convert reminderOffset of -1 to null for storage
    if (finalData.reminderOffset === -1) {
        finalData.reminderOffset = undefined;
    }
    onSubmit(finalData);
    onClose();
  };
  
  const handleReminderChange = (value: number) => {
    if (value > -1) {
        requestNotificationPermission();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline">{taskToEdit ? t('editTaskTitle', "Edit Task") : t('addTaskTitle', "Add New Task")}</DialogTitle>
          <DialogDescription>
            {taskToEdit ? t('editTaskDesc', "Update the details of your task.") : t('addTaskDesc', "Fill in the details for your new task.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
          <div>
            <Label htmlFor="title">{t('taskFormTitleLabel', "Title")}</Label>
            <Input id="title" {...register("title")} placeholder={t('taskFormTitlePlaceholder', "e.g., Finish project report")} />
            {errors.title && <p className="text-sm text-destructive mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <Label htmlFor="description">{t('taskFormDescriptionLabel', "Description (Optional)")}</Label>
            <Textarea id="description" {...register("description")} placeholder={t('taskFormDescriptionPlaceholder', "Add more details...")} />
            {errors.description && <p className="text-sm text-destructive mt-1">{errors.description.message}</p>}
          </div>
          <div>
            <Label htmlFor="notes">{t('taskFormNotesLabel', "Notes (Optional)")}</Label>
            <Textarea 
              id="notes" 
              {...register("notes")} 
              placeholder={t('taskFormNotesPlaceholder', "Add any relevant notes for this task...")} 
              className="min-h-[80px]"
            />
            {errors.notes && <p className="text-sm text-destructive mt-1">{errors.notes.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="priority">{t('taskFormPriorityLabel', "Priority")}</Label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <PrioritySelect
                    value={field.value as Priority}
                    onValueChange={(value) => field.onChange(value as Priority)}
                  />
                )}
              />
              {errors.priority && <p className="text-sm text-destructive mt-1">{errors.priority.message}</p>}
            </div>
            <div>
              <Label htmlFor="status">{t('taskFormStatusLabel', "Status")}</Label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <SelectTrigger id="status">
                      <SelectValue placeholder={t('taskFormStatusPlaceholder', "Select status")} />
                    </SelectTrigger>
                    <SelectContent>
                      {taskStatuses.map((status) => (
                        <SelectItem key={status} value={status}>
                          {t(`taskStatus_${status}`, status.charAt(0).toUpperCase() + status.slice(1))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.status && <p className="text-sm text-destructive mt-1">{errors.status.message}</p>}
            </div>
          </div>
          <div>
            <Label htmlFor="dueDate">{t('taskFormDueDateLabel', "Due Date (Optional)")}</Label>
            <Controller
              name="dueDate"
              control={control}
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-start font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      {field.value ? format(field.value, "PPP") : <span>{t('pickDate', "Pick a date")}</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              )}
            />
            {errors.dueDate && <p className="text-sm text-destructive mt-1">{errors.dueDate.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startTime">{t('taskFormStartTimeLabel', "Start Time")}</Label>
              <Input id="startTime" type="time" {...register("startTime")} placeholder={t('taskFormStartTimePlaceholder', "Select start time")} />
              {errors.startTime && <p className="text-sm text-destructive mt-1">{errors.startTime.message}</p>}
            </div>
            <div>
              <Label htmlFor="endTime">{t('taskFormEndTimeLabel', "End Time")}</Label>
              <Input id="endTime" type="time" {...register("endTime")} placeholder={t('taskFormEndTimePlaceholder', "Select end time")} />
              {errors.endTime && <p className="text-sm text-destructive mt-1">{errors.endTime.message}</p>}
            </div>
          </div>
          
          <div>
            <Label htmlFor="reminderOffset">{t('taskFormReminderLabel', "Reminder")}</Label>
             <Controller
                name="reminderOffset"
                control={control}
                render={({ field }) => (
                  <Select 
                    onValueChange={(value) => {
                      const numValue = Number(value);
                      field.onChange(numValue);
                      handleReminderChange(numValue);
                    }} 
                    defaultValue={String(field.value)}
                    disabled={!dueDateValue}
                  >
                    <SelectTrigger id="reminderOffset">
                      <SelectValue placeholder={t('taskFormReminderPlaceholder', "Select reminder time...")} />
                    </SelectTrigger>
                    <SelectContent>
                      {reminderOptions.map((opt) => (
                        <SelectItem key={opt.value} value={String(opt.value)}>
                          {t(opt.labelKey, opt.labelKey.replace(/_/g, ' '))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {!dueDateValue && <p className="text-xs text-muted-foreground mt-1">{t('taskFormReminderDisabledDesc', 'Set a due date to enable reminders.')}</p>}
              {errors.reminderOffset && <p className="text-sm text-destructive mt-1">{errors.reminderOffset.message}</p>}
          </div>

          {taskToEdit && ( 
             <div className="flex items-center space-x-2">
                <Controller
                    name="completed"
                    control={control}
                    render={({ field }) => (
                        <Checkbox
                            id="completed"
                            checked={field.value}
                            onCheckedChange={(value) => {
                                field.onChange(value);
                            }}
                        />
                    )}
                />
                <Label htmlFor="completed" className="cursor-pointer">{t('taskFormCompletedLabel', "Mark as completed")}</Label>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">{t('cancelBtn', "Cancel")}</Button>
            </DialogClose>
            <Button type="submit">{taskToEdit ? t('saveChangesBtn', "Save Changes") : t('addTaskBtn', "Add Task")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
