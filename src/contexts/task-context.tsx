
"use client";

import type { Task, NewTaskData, Goal, Resource, NewResourceData, TaskStatus } from "@/types";
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot, 
  Timestamp,
  arrayUnion,
  arrayRemove,
  type Unsubscribe, 
} from "firebase/firestore";
import { useAuth } from "./auth-context";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, startOfDay } from 'date-fns';
import { useLanguage } from "./language-context";
import { v4 as uuidv4 } from 'uuid';
import { interpolate } from "@/lib/utils"; 
import { useUserSettings } from "./user-settings-context";


interface TaskProviderProps {
  children: ReactNode;
}

interface TaskContextType {
  tasks: Task[];
  addTask: (taskData: NewTaskData) => Promise<string | null>;
  updateTask: (taskId: string, taskData: Partial<Omit<Task, "id" | "userId" | "createdAt" | "updatedAt">>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  toggleTaskCompletion: (taskId: string) => Promise<void>;
  updateTaskStatus: (taskId: string, newStatus: TaskStatus) => Promise<void>;
  getTaskById: (taskId: string) => Task | undefined;
  isLoading: boolean;
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  addHabitAsTask: (habit: { text: string; recurrence?: "daily" | "weekly" | "once" }, goal: Goal) => Promise<void>;
  addResourceToTask: (taskId: string, resourceData: NewResourceData) => Promise<void>;
  updateResourceInTask: (taskId: string, resourceId: string, resourceData: NewResourceData) => Promise<void>;
  deleteResourceFromTask: (taskId: string, resourceId: string) => Promise<void>;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

export const TaskProvider = ({ children }: TaskProviderProps) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();
  const sessionCompletedTaskCountRef = useRef(0);
  const unsubscribeTasksRef = useRef<Unsubscribe | null>(null);


  useEffect(() => {
    if (unsubscribeTasksRef.current) {
      unsubscribeTasksRef.current();
      unsubscribeTasksRef.current = null;
    }

    if (!currentUser?.uid || isLoadingSettings || (userSettings && userSettings.enableTaskFeatures === false)) {
      setTasks([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const tasksCollectionRef = collection(db, "tasks");
    const q = query(
      tasksCollectionRef,
      where("userId", "==", currentUser.uid),
      orderBy("createdAt", "desc")
    );

    unsubscribeTasksRef.current = onSnapshot(q, (querySnapshot) => {
      const userTasks: Task[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : (data.createdAt || new Date().toISOString());
        userTasks.push({
          id: docSnap.id,
          userId: data.userId,
          title: data.title,
          description: data.description,
          notes: data.notes,
          priority: data.priority,
          status: data.status || "todo",
          dueDate: data.dueDate,
          dueDateEpoch: data.dueDate ? parseISO(data.dueDate).getTime() : null,
          startTime: data.startTime,
          endTime: data.endTime,
          reminderOffset: data.reminderOffset === undefined ? null : data.reminderOffset,
          completed: data.completed,
          completedAt: data.completedAt || null, 
          createdAt: createdAt,
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : (data.updatedAt || createdAt),
          createdAtEpoch: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : new Date(createdAt).getTime(),
          goalId: data.goalId,
          isHabit: data.isHabit,
          habitDate: data.habitDate,
          originalSuggestedTaskId: data.originalSuggestedTaskId,
          moduleTitle: data.moduleTitle,
          resources: data.resources || [],
          sharedWith: data.sharedWith || [],
          ownerName: data.ownerName,
        });
      });
      setTasks(userTasks);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching tasks with onSnapshot:", error);
      toast({ title: t('errorFetchingTasksTitle'), description: t('errorFetchingTasksDesc'), variant: "destructive" });
      setIsLoading(false);
    });

    return () => {
      if (unsubscribeTasksRef.current) {
        unsubscribeTasksRef.current();
      }
    };
  }, [currentUser?.uid, t, toast, userSettings, isLoadingSettings]);


  const addTask = useCallback(async (taskData: NewTaskData): Promise<string | null> => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInTask'), variant: "destructive" });
      return null;
    }

    try {
      const taskPayloadForFirestore = {
        userId: currentUser.uid,
        title: taskData.title,
        description: taskData.description || null,
        notes: taskData.notes || null,
        priority: taskData.priority,
        status: taskData.status || "todo",
        dueDate: taskData.dueDate ? new Date(taskData.dueDate).toISOString() : null,
        startTime: taskData.startTime || null,
        endTime: taskData.endTime || null,
        reminderOffset: taskData.reminderOffset === undefined ? null : taskData.reminderOffset,
        completed: false,
        completedAt: null,
        createdAt: serverTimestamp(), 
        updatedAt: serverTimestamp(),
        goalId: taskData.goalId || null,
        isHabit: taskData.isHabit || false,
        habitDate: taskData.habitDate || null,
        originalSuggestedTaskId: taskData.originalSuggestedTaskId || null,
        moduleTitle: taskData.moduleTitle || null,
        ownerName: currentUser?.displayName || currentUser?.email || "Unknown",
        sharedWith: [],
        resources: [],
      };

      const docRef = await addDoc(collection(db, "tasks"), taskPayloadForFirestore);
      return docRef.id; 
    } catch (error) {
      console.error("Error adding task to Firestore:", error);
      toast({ title: t('errorAddingTaskTitle'), description: t('errorAddingTaskDesc'), variant: "destructive" });
      return null;
    }
  }, [currentUser, toast, t, userSettings]);


  const addHabitAsTask = useCallback(async (habit: { text: string; recurrence?: "daily" | "weekly" | "once" }, goal: Goal): Promise<void> => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    
    const habitTitle = habit.text.trim();
    if (habitTitle === '') return;
    
    const todayDateStr = format(startOfDay(new Date()), "yyyy-MM-dd");

    const existingTaskForToday = tasks.find(
      (task) =>
        task.isHabit && task.goalId === goal.id && task.title === habitTitle &&
        task.habitDate === todayDateStr && task.userId === currentUser.uid && !task.originalSuggestedTaskId
    );

    if (!existingTaskForToday) {
      const newTaskData: NewTaskData = {
        title: habitTitle,
        priority: "Medium",
        goalId: goal.id, 
        isHabit: true,
        habitDate: todayDateStr,
        dueDate: todayDateStr,
        status: "todo",
      };
      const newTaskId = await addTask(newTaskData);
      if (newTaskId) {
        const description = interpolate(t('habitTaskAddedDescSingle'), { habitTitle });
        toast({ title: t('habitTaskAddedTitle'), description });
      }
    } else {
      const description = interpolate(t('habitTaskExistsDescToday'), { habitTitle });
      toast({ title: t('habitTaskExistsTitle'), description, variant: "default" });
    }

  }, [currentUser, addTask, tasks, toast, t, userSettings]);


  const updateTask = useCallback(async (taskId: string, taskData: Partial<Omit<Task, "id" | "userId" | "createdAt" | "updatedAt">>) => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    try {
      const taskDocRef = doc(db, "tasks", taskId);
      const dataToUpdate = { ...taskData } as any; 
      if (taskData.dueDate) {
        dataToUpdate.dueDate = new Date(taskData.dueDate).toISOString();
      } else if (taskData.hasOwnProperty('dueDate') && taskData.dueDate === undefined) {
        dataToUpdate.dueDate = null;
      }
      if (taskData.hasOwnProperty('notes')) { 
        dataToUpdate.notes = taskData.notes || null;
      }
      if (taskData.hasOwnProperty('completed')) {
        dataToUpdate.completedAt = taskData.completed ? serverTimestamp() : null;
      }
      if (taskData.hasOwnProperty('startTime')) {
        dataToUpdate.startTime = taskData.startTime || null;
      }
      if (taskData.hasOwnProperty('endTime')) {
        dataToUpdate.endTime = taskData.endTime || null;
      }
       if (taskData.hasOwnProperty('reminderOffset')) {
        dataToUpdate.reminderOffset = taskData.reminderOffset === undefined ? null : taskData.reminderOffset;
      }
      
      await updateDoc(taskDocRef, { ...dataToUpdate, updatedAt: serverTimestamp() });
    } catch (error) {
      console.error("Error updating task in Firestore:", error);
      toast({ title: t('errorUpdatingTaskTitle'), description: t('errorUpdatingTaskDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, userSettings]);

  const deleteTask = useCallback(async (taskId: string) => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    try {
      const taskDocRef = doc(db, "tasks", taskId);
      await deleteDoc(taskDocRef);
      toast({ title: t('taskDeletedSuccessTitle'), description: t('taskDeletedSuccessDesc') });
    } catch (error) {
      console.error("Error deleting task from Firestore:", error);
      toast({ title: t('errorDeletingTaskTitle'), description: t('errorDeletingTaskDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, userSettings]);

  const toggleTaskCompletion = useCallback(async (taskId: string) => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    const task = tasks.find(t => t.id === taskId); 
    if (task) {
      const previouslyCompleted = task.completed;
      const newCompletedStatus = !task.completed;
      const newCompletedAt = newCompletedStatus ? serverTimestamp() : null;
      const newStatus = newCompletedStatus ? "done" : "todo"; 
      try {
        const taskDocRef = doc(db, "tasks", taskId);
        await updateDoc(taskDocRef, { 
            completed: newCompletedStatus, 
            completedAt: newCompletedAt,
            status: newStatus,
            updatedAt: serverTimestamp()
        });
        
        if (newCompletedStatus && !previouslyCompleted) {
          sessionCompletedTaskCountRef.current += 1;
          const count = sessionCompletedTaskCountRef.current;

          if (count === 1) {
            toast({ title: t('congratsTasks1Title'), description: t('congratsTasks1Desc') });
          } else if (count === 3) {
            toast({ title: t('congratsTasks3Title'), description: t('congratsTasks3Desc') });
          } else if (count === 5) {
            toast({ title: t('congratsTasks5Title'), description: t('congratsTasks5Desc') });
          }
        } else if (!newCompletedStatus && previouslyCompleted) {
          if (sessionCompletedTaskCountRef.current > 0) {
            sessionCompletedTaskCountRef.current -= 1;
          }
        }
        
      } catch (error) {
        console.error("Error toggling task completion in Firestore:", error);
        toast({ title: t('errorToggleTaskTitle'), description: t('errorToggleTaskDesc'), variant: "destructive" });
      }
    }
  }, [currentUser, tasks, toast, t, userSettings]);

  const updateTaskStatus = useCallback(async (taskId: string, newStatus: TaskStatus) => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    const task = tasks.find(t => t.id === taskId); 
    if (task) {
      const isNowCompleted = newStatus === "done";
      const wasCompleted = task.completed;
      
      const updatePayload: any = {
        status: newStatus,
        completed: isNowCompleted,
        updatedAt: serverTimestamp(),
      };

      if (isNowCompleted && !wasCompleted) {
        updatePayload.completedAt = serverTimestamp();
      } else if (!isNowCompleted && wasCompleted) {
        updatePayload.completedAt = null;
      }
      
      try {
        const taskDocRef = doc(db, "tasks", taskId);
        await updateDoc(taskDocRef, updatePayload);
        
        const translatedStatusText = t(`taskStatus_${newStatus}`, newStatus);
        const finalDescription = interpolate(t('taskStatusUpdatedDesc'), { status: translatedStatusText });

        toast({ title: t('taskStatusUpdatedTitle'), description: finalDescription });
      } catch (error) {
        console.error("Error updating task status in Firestore:", error);
        toast({ title: t('errorUpdatingStatusTitle'), description: t('errorUpdatingStatusDesc'), variant: "destructive" });
      }
    }
  }, [currentUser, tasks, toast, t, userSettings]);
  
  const getTaskById = useCallback((taskId: string) => {
    return tasks.find(task => task.id === taskId);
  }, [tasks]);

  const addResourceToTask = useCallback(async (taskId: string, resourceData: NewResourceData) => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    const taskRef = doc(db, "tasks", taskId);
    const newResource: Resource = {
      ...resourceData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await updateDoc(taskRef, {
        resources: arrayUnion(newResource),
        updatedAt: serverTimestamp(),
      });
      toast({ title: t('resourceAddedSuccessTitle'), description: t('resourceAddedSuccessDescTask') });
    } catch (error) {
      console.error("Error adding resource to task:", error);
      toast({ title: t('errorAddingResourceTitle'), description: t('errorAddingResourceDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, userSettings]);

  const updateResourceInTask = useCallback(async (taskId: string, resourceId: string, resourceData: NewResourceData) => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    const taskRef = doc(db, "tasks", taskId);
    try {
      const taskDoc = tasks.find(t => t.id === taskId); 
      if (!taskDoc || !taskDoc.resources) throw new Error("Task or resources not found for update.");

      const updatedResources = taskDoc.resources.map(res => 
        res.id === resourceId ? { ...res, ...resourceData, id: res.id, createdAt: res.createdAt, updatedAt: new Date().toISOString() } : res
      );
      
      await updateDoc(taskRef, { resources: updatedResources, updatedAt: serverTimestamp() });
      toast({ title: t('resourceUpdatedSuccessTitle'), description: t('resourceUpdatedSuccessDesc') });
    } catch (error) {
      console.error("Error updating resource in task:", error);
      toast({ title: t('errorUpdatingResourceTitle'), description: t('errorUpdatingResourceDesc'), variant: "destructive" });
    }
  }, [currentUser, tasks, toast, t, userSettings]);

  const deleteResourceFromTask = useCallback(async (taskId: string, resourceId: string) => {
    if (!currentUser || (userSettings && userSettings.enableTaskFeatures === false)) return;
    const taskRef = doc(db, "tasks", taskId);
    try {
      const taskDoc = tasks.find(t => t.id === taskId); 
      if (!taskDoc || !taskDoc.resources) throw new Error("Task or resources not found for deletion.");
      
      const resourceToDelete = taskDoc.resources.find(res => res.id === resourceId);
      if (!resourceToDelete) throw new Error("Resource not found for deletion.");

      await updateDoc(taskRef, {
        resources: arrayRemove(resourceToDelete),
        updatedAt: serverTimestamp(),
      });
      toast({ title: t('resourceDeletedSuccessTitle'), description: t('resourceDeletedSuccessDesc') });
    } catch (error) {
      console.error("Error deleting resource from task:", error);
      toast({ title: t('errorDeletingResourceTitle'), description: t('errorDeletingResourceDesc'), variant: "destructive" });
    }
  }, [currentUser, tasks, toast, t, userSettings]);


  return (
    <TaskContext.Provider value={{ 
        tasks, addTask, updateTask, deleteTask, toggleTaskCompletion, updateTaskStatus,
        getTaskById, isLoading, setTasks, addHabitAsTask, 
        addResourceToTask, updateResourceInTask, deleteResourceFromTask
    }}>
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (context === undefined) {
    throw new Error("useTasks must be used within a TaskProvider");
  }
  return context;
};
