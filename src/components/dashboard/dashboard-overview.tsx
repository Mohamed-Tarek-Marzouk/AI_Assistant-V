
"use client";

import React, { useState, useCallback } from "react";
import { useTasks } from "@/contexts/task-context";
import { MonthlyCalendar } from "./monthly-calendar";
import { TaskList } from "@/components/tasks/task-list";
import { TaskFormModal } from "@/components/tasks/task-form-modal";
import type { Task } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { parseISO, isToday, isFuture, differenceInDays } from "date-fns";
import { useLanguage } from "@/contexts/language-context";
import { DailyTipCard } from "./daily-tip-card"; 
import { FocusModeView } from "@/components/tasks/focus-mode-view";

export function DashboardOverview() {
  const { tasks, addTask, updateTask, isLoading: tasksLoading } = useTasks();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const { t, isLoadingTranslations } = useLanguage();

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

  const handleFormSubmit = useCallback((data: Omit<Task, "id" | "completed" | "createdAt"> & { dueDate?: Date, completed?: boolean }) => {
    const taskData = {
      ...data,
      dueDate: data.dueDate ? data.dueDate.toISOString() : undefined,
    };
    if (taskToEdit) {
      updateTask(taskToEdit.id, taskData);
    } else {
      addTask(taskData);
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

  const upcomingTasks = tasks.filter(task => 
    !task.completed && 
    task.dueDate && 
    (isToday(parseISO(task.dueDate)) || (isFuture(parseISO(task.dueDate)) && differenceInDays(parseISO(task.dueDate), new Date()) <= 7))
  ).sort((a,b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());

  if (tasksLoading || isLoadingTranslations) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-6 w-2/3 mt-2" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-32 w-full" /> {/* Placeholder for DailyTipCard */}
            <Skeleton className="h-[400px] w-full" /> {/* Placeholder for MonthlyCalendar */}
          </div>
          <div className="lg:col-span-1 space-y-4">
            <Skeleton className="h-8 w-1/2 mt-6" /> {/* Upcoming Tasks Title */}
            <Skeleton className="h-24 w-full" /> {/* TaskList item skeleton */}
            <Skeleton className="h-24 w-full" /> {/* TaskList item skeleton */}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">{t('dashboard', 'Dashboard')}</h1>
        <p className="text-muted-foreground">
          {t('welcomeMessageDashboard', "Welcome back! Here's an overview of your tasks and schedule.")}
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <DailyTipCard />
          <MonthlyCalendar tasks={tasks} onTaskClick={handleOpenModal} />
        </div>
        <div className="lg:col-span-1">
          <TaskList
            tasks={upcomingTasks}
            onEditTask={handleOpenModal}
            onStartFocus={handleStartFocus} // Pass down onStartFocus
            showFilters={false}
            showSearch={false}
            listTitle={t('upcomingTasksTitle', "Upcoming Tasks (Next 7 Days)")}
            enableGrouping={false}
            singleColumnLayout={true} 
          />
          {upcomingTasks.length === 0 && (
            <div className="mt-4 text-center p-6 border rounded-lg bg-card">
              <p className="text-muted-foreground">{t('noUpcomingTasks', "No upcoming tasks in the next 7 days.")}</p>
            </div>
          )}
        </div>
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
