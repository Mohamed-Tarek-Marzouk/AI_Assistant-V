
"use client";

import React, { useState, useCallback } from "react";
import type { Task, Resource, NewResourceData } from "@/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { PriorityBadge } from "./priority-badge";
import { format, parseISO } from "date-fns";
import { CalendarDays, Edit3, Trash2, StickyNote, Target as FocusIcon, Clock, Share2, Users } from "lucide-react";
import { useTasks } from "@/contexts/task-context";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";
import { ResourceList } from "@/components/resources/ResourceList";
import { ResourceForm } from "@/components/resources/ResourceForm";
import { useUserSettings } from "@/contexts/user-settings-context";
import { useAuth } from "@/contexts/auth-context";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ShareTaskDialog } from "./share-task-dialog";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onStartFocus?: (task: Task) => void;
}

const formatTimeDisplay = (isoStringWithDate?: string): string => {
  if (!isoStringWithDate) return "";
  try {
    return format(parseISO(isoStringWithDate), "HH:mm"); // e.g., "14:30"
    // For AM/PM format: return format(parseISO(isoStringWithDate), "p");
  } catch (e) {
    // If parsing fails, it might be just HH:mm string. Return as is or handle.
    if (typeof isoStringWithDate === 'string' && /^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/.test(isoStringWithDate)) {
      return isoStringWithDate;
    }
    console.warn("Invalid time string for formatting:", isoStringWithDate, e);
    return ""; 
  }
};

const TaskCardMemoized = ({ task, onEdit, onStartFocus }: TaskCardProps) => {
  const { deleteTask, toggleTaskCompletion, addResourceToTask, updateResourceInTask, deleteResourceFromTask } = useTasks();
  const { t } = useLanguage();
  const { currentUser } = useAuth();
  const { settings: userSettings, isLoadingSettings: isLoadingUserSettings } = useUserSettings(); 
  const [isResourceFormOpen, setIsResourceFormOpen] = useState(false);
  const [resourceToEdit, setResourceToEdit] = useState<Resource | null>(null);
  const [isSubmittingResource, setIsSubmittingResource] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);

  const showFocusModeButton = !isLoadingUserSettings && (userSettings?.enableTaskFeatures && userSettings?.enableFocusMode);

  const handleToggleCompletion = React.useCallback(() => {
    toggleTaskCompletion(task.id);
  }, [task.id, toggleTaskCompletion]);

  const handleDelete = React.useCallback(() => {
    deleteTask(task.id);
  }, [task.id, deleteTask]);

  const handleEdit = React.useCallback(() => {
    onEdit(task);
  }, [onEdit, task]);

  const handleFocus = React.useCallback(() => {
    if (showFocusModeButton && onStartFocus && !task.completed) {
      onStartFocus(task);
    }
  }, [onStartFocus, task, showFocusModeButton]);

  const handleOpenAddResourceForm = () => {
    setResourceToEdit(null);
    setIsResourceFormOpen(true);
  };

  const handleOpenEditResourceForm = (resource: Resource) => {
    setResourceToEdit(resource);
    setIsResourceFormOpen(true);
  };

  const handleCloseResourceForm = () => {
    setIsResourceFormOpen(false);
    setResourceToEdit(null);
  };

  const handleResourceFormSubmit = async (data: NewResourceData) => {
    setIsSubmittingResource(true);
    if (resourceToEdit) {
      await updateResourceInTask(task.id, resourceToEdit.id, data);
    } else {
      await addResourceToTask(task.id, data);
    }
    setIsSubmittingResource(false);
    handleCloseResourceForm();
  };

  const handleDeleteResource = async (resourceId: string) => {
    await deleteResourceFromTask(task.id, resourceId);
  };
  
  const startTimeFormatted = task.startTime ? formatTimeDisplay(task.startTime) : null;
  const endTimeFormatted = task.endTime ? formatTimeDisplay(task.endTime) : null;
  const isOwnedByCurrentUser = currentUser?.uid === task.userId;

  return (
    <>
      <Card 
        className={cn(
          "transition-shadow hover:shadow-md flex flex-col h-full",
          task.completed && "opacity-60"
        )}
      >
        <CardHeader className="pt-2">
          <div className="flex items-start justify-between">
            <CardTitle className={cn("text-lg font-headline", task.completed && "line-through")}>{task.title}</CardTitle>
            <PriorityBadge priority={task.priority} />
          </div>

          {!isOwnedByCurrentUser && task.ownerName && (
            <CardDescription className="text-xs pt-1">
              {t('taskCardSharedByLabel', 'Shared by:')} {task.ownerName}
            </CardDescription>
          )}
          {task.sharedWith && task.sharedWith.length > 0 && (
             <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                <Users className="h-3 w-3"/>
                <div className="flex -space-x-2 overflow-hidden">
                    {task.sharedWith.slice(0, 3).map((email, index) => (
                         <Avatar key={index} className="h-4 w-4 border-2 border-background">
                            <AvatarFallback className="text-[8px]">{email.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                    ))}
                </div>
                {task.sharedWith.length > 3 && (
                    <span className="text-xs">+{task.sharedWith.length - 3}</span>
                )}
             </div>
          )}

          {task.description && (
            <CardDescription className={cn("text-sm pt-1", task.completed && "line-through")}>{task.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-2 flex-grow">
          {(task.dueDate || startTimeFormatted || endTimeFormatted) && (
            <div className="flex items-center text-xs text-muted-foreground">
              {task.dueDate && (
                <>
                  <CalendarDays className="me-2 h-3.5 w-3.5" />
                  <span>{t('taskCardDueDateLabel', "Due")}: {format(parseISO(task.dueDate), "PPP")}</span>
                </>
              )}
              {(startTimeFormatted || endTimeFormatted) && (
                <span className={cn(task.dueDate && "ms-2 ps-2 border-s border-muted-foreground/30")}>
                  <Clock className="me-1 h-3.5 w-3.5 inline-block align-middle" />
                  {startTimeFormatted && !endTimeFormatted && <span>{t('taskCardStartTimeOnlyLabel', "Starts:")} {startTimeFormatted}</span>}
                  {!startTimeFormatted && endTimeFormatted && <span>{t('taskCardEndTimeOnlyLabel', "Ends:")} {endTimeFormatted}</span>}
                  {startTimeFormatted && endTimeFormatted && <span>{startTimeFormatted} - {endTimeFormatted}</span>}
                </span>
              )}
            </div>
          )}
          {task.notes && (
            <div className="mt-2 pt-2 border-t border-border/50">
              <div className="flex items-start text-xs text-muted-foreground">
                <StickyNote className="me-2 h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                <p className="whitespace-pre-wrap break-words">
                  <span className="font-medium">{t('taskCardNotesLabel', "Notes")}: </span>
                  {task.notes}
                </p>
              </div>
            </div>
          )}
          <ResourceList
            resources={task.resources || []}
            onAddResource={handleOpenAddResourceForm}
            onEditResource={handleOpenEditResourceForm}
            onDeleteResource={handleDeleteResource}
            entityType="task"
            isArchived={task.completed} 
          />
        </CardContent>
        <CardFooter className="flex justify-between items-center mt-auto pt-3 border-t">
          <div className="flex items-center space-x-2">
            <Checkbox
              id={`task-${task.id}-checkbox`}
              checked={task.completed}
              onCheckedChange={handleToggleCompletion}
              aria-label={t('taskCardMarkCompleteAriaLabel', `Mark task "${task.title}" as ${task.completed ? t('incompleteStatus', 'incomplete') : t('completeStatus', 'complete')}`)}
            />
            <label htmlFor={`task-${task.id}-checkbox`} className="text-sm cursor-pointer">
              {task.completed ? t('taskCardCompletedLabel', "Completed") : t('taskCardMarkCompleteLabel', "Mark as complete")}
            </label>
          </div>
          <div className="flex space-x-1">
            {showFocusModeButton && onStartFocus && !task.completed && (
              <Button variant="ghost" size="icon" onClick={handleFocus} aria-label={t('taskCardFocusAriaLabel', `Focus on task ${task.title}`)} title={t('taskCardFocusTooltip', 'Start Focus Session')}>
                <FocusIcon className="h-4 w-4" />
              </Button>
            )}
             {isOwnedByCurrentUser && (
                 <Button variant="ghost" size="icon" onClick={() => setIsShareDialogOpen(true)} aria-label={t('taskCardShareAriaLabel', `Share task ${task.title}`)} title={t('taskCardShareTooltip', 'Share Task')}>
                    <Share2 className="h-4 w-4" />
                </Button>
            )}
            <Button variant="ghost" size="icon" onClick={handleEdit} aria-label={t('taskCardEditAriaLabel', `Edit task ${task.title}`)}>
              <Edit3 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleDelete} aria-label={t('taskCardDeleteAriaLabel', `Delete task ${task.title}`)} className="text-destructive hover:text-destructive/90">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardFooter>
      </Card>
      <ResourceForm
        isOpen={isResourceFormOpen}
        onClose={handleCloseResourceForm}
        onSubmit={handleResourceFormSubmit}
        initialData={resourceToEdit ? resourceToEdit : undefined}
        isSubmitting={isSubmittingResource}
      />
      <ShareTaskDialog
        isOpen={isShareDialogOpen}
        onClose={() => setIsShareDialogOpen(false)}
        task={task}
      />
    </>
  );
};

export const TaskCard = React.memo(TaskCardMemoized);
