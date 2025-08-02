
"use client";

import React, { useState, useCallback } from "react";
import { useTasks } from "@/contexts/task-context";
import { TaskList } from "@/components/tasks/task-list";
import { TaskFormModal, type TaskFormData } from "@/components/tasks/task-form-modal";
import { Button } from "@/components/ui/button";
import { PlusCircle, Zap } from "lucide-react";
import type { Task, NewTaskData } from "@/types";
import { AiTaskSuggester } from "@/components/tasks/ai-task-suggester";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/language-context";
import { FocusModeView } from "@/components/tasks/focus-mode-view";
import { useUserSettings } from "@/contexts/user-settings-context"; 
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";
import { format } from "date-fns";

export default function TasksPage() {
  const { tasks, addTask, updateTask, isLoading: tasksLoading } = useTasks();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [isAiSuggesterOpen, setIsAiSuggesterOpen] = useState(false);
  const { t, isLoadingTranslations } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings(); 

  const [isFocusModeOpen, setIsFocusModeOpen] = useState(false);
  const [taskInFocus, setTaskInFocus] = useState<Task | null>(null);

  const handleOpenModal = useCallback((task?: Task) => {
    setTaskToEdit(task || null);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setTaskToEdit(null);
  }, []);

  const handleFormSubmit = useCallback((formData: TaskFormData) => {
    const dataForContext: NewTaskData = {
        title: formData.title,
        description: formData.description,
        notes: formData.notes,
        priority: formData.priority,
        status: formData.status,
        dueDate: formData.dueDate ? formData.dueDate.toISOString() : undefined,
        completed: formData.completed,
        startTime: formData.dueDate && formData.startTime 
                   ? `${format(formData.dueDate, 'yyyy-MM-dd')}T${formData.startTime}` 
                   : undefined,
        endTime: formData.dueDate && formData.endTime 
                 ? `${format(formData.dueDate, 'yyyy-MM-dd')}T${formData.endTime}` 
                 : undefined,
      };

    if (taskToEdit) {
      updateTask(taskToEdit.id, dataForContext);
    } else {
      addTask(dataForContext);
    }
  }, [taskToEdit, addTask, updateTask]);

  const handleStartFocus = useCallback((task: Task) => {
    setTaskInFocus(task);
    setIsFocusModeOpen(true);
  }, []);

  const handleCloseFocus = useCallback(() => {
    setIsFocusModeOpen(false);
    setTaskInFocus(null);
  }, []);
  
  if (tasksLoading || isLoadingTranslations || isLoadingSettings) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <Skeleton className="h-20 w-full" /> {/* Filter/Sort Skeleton */}
        <Skeleton className="h-10 w-1/3 my-4" /> {/* Group Header Skeleton */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1,2,3].map(i => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      </div>
    )
  }

  if (!isLoadingSettings && userSettings?.enableTaskFeatures === false) {
    return <FeatureDisabledMessage featureNameKey="featureTasksDisabledName" defaultFeatureName="Task Management" />;
  }

  const showAITaskSuggesterButton = userSettings?.enableTaskFeatures && userSettings?.enableAITaskSuggestions;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold font-headline tracking-tight">{t('myTasks', 'My Tasks')}</h1>
        <div className="flex gap-2">
          {showAITaskSuggesterButton && (
            <Dialog open={isAiSuggesterOpen} onOpenChange={setIsAiSuggesterOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Zap className="me-2 h-4 w-4" />
                  {t('aiSuggestions', 'AI Suggestions')}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="font-headline">{t('aiTaskSuggesterTitle', 'AI Task Suggester')}</DialogTitle>
                </DialogHeader>
                <AiTaskSuggester />
              </DialogContent>
            </Dialog>
          )}
          <Button onClick={() => handleOpenModal()}>
            <PlusCircle className="me-2 h-4 w-4" />
            {t('addTask', 'Add Task')}
          </Button>
        </div>
      </div>

      <TaskList 
        tasks={tasks} 
        onEditTask={handleOpenModal} 
        onStartFocus={handleStartFocus}
        showFilters={true}
        showSearch={true}
      />

      <TaskFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleFormSubmit}
        taskToEdit={taskToEdit}
      />

      {taskInFocus && (
        <FocusModeView
          isOpen={isFocusModeOpen}
          onClose={handleCloseFocus}
          task={taskInFocus}
        />
      )}
    </div>
  );
}
