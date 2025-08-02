
"use client";

import React, { useState, useCallback, useMemo } from "react";
import { useTasks } from "@/contexts/task-context";
import { TaskList } from "@/components/tasks/task-list";
import { TaskFormModal, type TaskFormData } from "@/components/tasks/task-form-modal";
import type { Task, NewTaskData } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/language-context";
import { FocusModeView } from "@/components/tasks/focus-mode-view";
import { useUserSettings } from "@/contexts/user-settings-context";
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";
import { Zap, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";

export default function QuickWinsPage() {
  const { tasks, addTask, updateTask, isLoading: tasksLoading } = useTasks();
  const { t, isLoadingTranslations } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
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
      // Adding new tasks might not be the primary goal of "Quick Wins",
      // but keeping the modal consistent for editing.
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

  const quickWinTasks = useMemo(() => {
    return tasks.filter(task => task.priority === "Low" && !task.completed);
  }, [tasks]);

  if (tasksLoading || isLoadingTranslations || isLoadingSettings) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-2">
          <Zap className="h-8 w-8 text-primary" />
          <Skeleton className="h-10 w-1/2" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-48 w-full" /> {/* Placeholder for TaskList */}
      </div>
    );
  }

  if (!userSettings?.enableQuickWinsMode) {
    return <FeatureDisabledMessage featureNameKey="quickWinsFeatureDisabledName" defaultFeatureName="Quick Win Mode" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <Zap className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold font-headline tracking-tight">{t('quickWinsPageTitle', 'Quick Wins')}</h1>
        </div>
        <p className="text-muted-foreground">
          {t('quickWinsPageSubtitle', "Tackle these small tasks to get a boost of productivity and motivation!")}
        </p>
      </div>

      {quickWinTasks.length > 0 ? (
        <TaskList
          tasks={quickWinTasks}
          onEditTask={handleOpenModal}
          onStartFocus={handleStartFocus}
          showFilters={false}
          showSearch={false}
          enableGrouping={false}
          singleColumnLayout={true}
        />
      ) : (
        <Card className="mt-8 text-center py-10 border-2 border-dashed rounded-lg bg-card shadow-sm">
          <CardContent className="flex flex-col items-center justify-center gap-4">
            <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
            <div className="space-y-1">
              <h3 className="text-xl font-semibold font-headline">{t('noQuickWinsAvailableTitle', "No Quick Wins Available")}</h3>
              <p className="text-muted-foreground max-w-sm">
                {t('noQuickWinsAvailableDesc', "All your low-priority tasks are complete, or there are no low-priority tasks. Great job! Add more tasks or adjust priorities.")}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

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
