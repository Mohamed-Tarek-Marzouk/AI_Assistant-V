
"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useTasks } from "@/contexts/task-context";
import type { Task, TaskStatus, NewTaskData } from "@/types";
import { KanbanColumn } from "@/components/kanban/KanbanColumn";
import { TaskFormModal, type TaskFormData } from "@/components/tasks/task-form-modal";
import { Button } from "@/components/ui/button";
import { PlusCircle, LayoutGrid } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/language-context";
import { FocusModeView } from "@/components/tasks/focus-mode-view";
import { useUserSettings } from "@/contexts/user-settings-context";
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";
import { format } from "date-fns";

export default function KanbanPage() {
  const { tasks, isLoading: tasksLoading, addTask, updateTask, updateTaskStatus } = useTasks(); 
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

  const handleFormSubmit = useCallback(async (formData: TaskFormData) => {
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
      await updateTask(taskToEdit.id, dataForContext);
    } else {
      await addTask(dataForContext);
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


  const categorizedTasks = useMemo(() => {
    const todo: Task[] = [];
    const inprogress: Task[] = [];
    const done: Task[] = [];

    tasks.forEach(task => {
      switch (task.status) {
        case "todo":
          todo.push(task);
          break;
        case "inprogress":
          inprogress.push(task);
          break;
        case "done":
          done.push(task);
          break;
        default: 
          todo.push(task); 
          break;
      }
    });
    return { todo, inprogress, done };
  }, [tasks]);


  if (tasksLoading || isLoadingTranslations || isLoadingSettings) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-8 w-8 text-primary" />
            <Skeleton className="h-10 w-48" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-10rem)]">
          <Skeleton className="h-full w-full rounded-lg" />
          <Skeleton className="h-full w-full rounded-lg" />
          <Skeleton className="h-full w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (!isLoadingSettings && userSettings?.enableTaskFeatures === false) {
    return <FeatureDisabledMessage featureNameKey="featureKanbanDisabledName" defaultFeatureName="Kanban Board" />;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold font-headline tracking-tight">{t('kanbanBoardTitle', "Kanban Board")}</h1>
        </div>
        <Button onClick={() => handleOpenModal()}>
          <PlusCircle className="me-2 h-4 w-4" />
          {t('addTask', 'Add Task')}
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-grow overflow-hidden">
        <KanbanColumn 
            title={t('kanbanColumn_todo', "To Do")} 
            tasks={categorizedTasks.todo} 
            statusKey="todo"
            onEditTask={handleOpenModal}
            onStartFocus={handleStartFocus}
        />
        <KanbanColumn 
            title={t('kanbanColumn_inprogress', "In Progress")} 
            tasks={categorizedTasks.inprogress} 
            statusKey="inprogress"
            onEditTask={handleOpenModal}
            onStartFocus={handleStartFocus}
        />
        <KanbanColumn 
            title={t('kanbanColumn_done', "Done")} 
            tasks={categorizedTasks.done} 
            statusKey="done"
            onEditTask={handleOpenModal}
            onStartFocus={handleStartFocus}
        />
      </div>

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
