
"use client";

import type { Goal, GoalModule, SuggestedTask, NewGoalData, Locale, Resource, NewResourceData, GoalTemplate } from "@/types";
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import { breakdownGoalIntoModules, type GoalBreakdownInput } from "@/ai/flows/goal-breakdown-flow";
import { db } from "@/lib/firebase"; 
import {
  collection,
  addDoc,
  doc,
  updateDoc,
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
import { useLanguage } from "./language-context";
import { v4 as uuidv4 } from 'uuid';
import { interpolate } from "@/lib/utils"; 
import { useUserSettings } from "./user-settings-context";
import { add } from "date-fns";

interface GoalContextType {
  goals: Goal[]; 
  archivedGoals: Goal[];
  addGoal: (goalData: NewGoalData) => Promise<string | null>; 
  addGoalFromTemplate: (template: GoalTemplate) => Promise<string | null>;
  updateGoal: (goalId: string, goalData: Partial<Omit<Goal, "id" | "userId" | "createdAt" | "updatedAt">>) => Promise<void>;
  breakdownGoalAndStore: (goalId: string, language: Locale) => Promise<void>;
  toggleSuggestedTaskCompletion: (goalId: string, moduleId: string, suggestedTaskId: string) => Promise<void>;
  toggleArchiveGoal: (goalId: string, currentArchivedStatus?: boolean) => Promise<void>;
  isLoading: boolean; 
  isLoadingArchived: boolean; 
  isLoadingBreakdown: Record<string, boolean>;
  setGoals: React.Dispatch<React.SetStateAction<Goal[]>>; 
  addResourceToGoal: (goalId: string, resourceData: NewResourceData) => Promise<void>;
  updateResourceInGoal: (goalId: string, resourceId: string, resourceData: NewResourceData) => Promise<void>;
  deleteResourceFromGoal: (goalId: string, resourceId: string) => Promise<void>;
}

const GoalContext = createContext<GoalContextType | undefined>(undefined);

export const GoalProvider = ({ children }: { children: ReactNode }) => {
  const [goals, setGoals] = useState<Goal[]>([]); 
  const [archivedGoals, setArchivedGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true); 
  const [isLoadingArchived, setIsLoadingArchived] = useState(true); 
  const [isLoadingBreakdown, setIsLoadingBreakdown] = useState<Record<string, boolean>>({});
  const { currentUser } = useAuth();
  const { toast } = useToast(); 
  const { t } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();
  const unsubscribeActiveGoalsRef = useRef<Unsubscribe | null>(null);
  const unsubscribeArchivedGoalsRef = useRef<Unsubscribe | null>(null);

  const parseGoalData = (docSnap: any): Goal => {
    const data = docSnap.data();
    const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : (data.createdAt || new Date().toISOString());
    const modules: GoalModule[] | undefined = data.modules?.map((mod: any) => ({
      id: mod.id || `module-${Math.random().toString(36).substr(2, 9)}`,
      title: mod.title || "Untitled Module",
      description: mod.description || "",
      status: mod.status || "pending",
      suggestedTasks: mod.suggestedTasks?.map((st: any, index: number) => ({
        id: st.id || `${mod.id || 'module'}-task-${index}`,
        title: st.title || "Untitled Task",
        completed: typeof st.completed === 'boolean' ? st.completed : false,
        recurrence: st.recurrence,
      })) || [],
    }));
    return {
      id: docSnap.id,
      userId: data.userId,
      description: data.description,
      targetDate: data.targetDate, 
      hoursPerWeek: data.hoursPerWeek,
      modules: modules, 
      createdAt: createdAt,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : (data.updatedAt || createdAt),
      isArchived: data.isArchived || false,
      notes: data.notes,
      resources: data.resources || [],
      sharedWith: data.sharedWith || [],
      ownerName: data.ownerName,
    };
  };

  useEffect(() => {
    if (unsubscribeActiveGoalsRef.current) unsubscribeActiveGoalsRef.current();
    if (unsubscribeArchivedGoalsRef.current) unsubscribeArchivedGoalsRef.current();
    unsubscribeActiveGoalsRef.current = null;
    unsubscribeArchivedGoalsRef.current = null;

    if (!currentUser?.uid || isLoadingSettings || (userSettings && userSettings.enableGoalFeatures === false)) {
      setGoals([]);
      setArchivedGoals([]);
      setIsLoading(false);
      setIsLoadingArchived(false);
      return;
    }

    setIsLoading(true);
    setIsLoadingArchived(true);

    const goalsCollectionRef = collection(db, "goals");

    const activeQuery = query(
      goalsCollectionRef,
      where("userId", "==", currentUser.uid),
      where("isArchived", "==", false), 
      orderBy("createdAt", "desc")
    );
    unsubscribeActiveGoalsRef.current = onSnapshot(activeQuery, (querySnapshot) => {
      const userGoals: Goal[] = [];
      querySnapshot.forEach((docSnap) => userGoals.push(parseGoalData(docSnap)));
      setGoals(userGoals);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching active goals with onSnapshot:", error);
      toast({ title: t('errorFetchingGoalsTitle'), description: t('errorFetchingGoalsDesc'), variant: "destructive" });
      setIsLoading(false);
    });

    const archivedQuery = query(
      goalsCollectionRef,
      where("userId", "==", currentUser.uid),
      where("isArchived", "==", true),
      orderBy("createdAt", "desc")
    );
    unsubscribeArchivedGoalsRef.current = onSnapshot(archivedQuery, (querySnapshot) => {
      const userArchivedGoals: Goal[] = [];
      querySnapshot.forEach((docSnap) => userArchivedGoals.push(parseGoalData(docSnap)));
      setArchivedGoals(userArchivedGoals);
      setIsLoadingArchived(false);
    }, (error) => {
      console.error("Error fetching archived goals with onSnapshot:", error);
      toast({ title: t('errorFetchingArchivedGoalsTitle'), description: t('errorFetchingArchivedGoalsDesc'), variant: "destructive"});
      setIsLoadingArchived(false);
    });

    return () => {
      if (unsubscribeActiveGoalsRef.current) unsubscribeActiveGoalsRef.current();
      if (unsubscribeArchivedGoalsRef.current) unsubscribeArchivedGoalsRef.current();
    };
  }, [currentUser?.uid, t, toast, userSettings, isLoadingSettings]);


  const addGoal = useCallback(async (goalData: NewGoalData): Promise<string | null> => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInGoal'), variant: "destructive" });
      return null;
    }
    
    try {
      const payloadForFirestore = {
        userId: currentUser.uid,
        description: goalData.description,
        targetDate: goalData.targetDate,
        hoursPerWeek: goalData.hoursPerWeek,
        createdAt: serverTimestamp(), 
        updatedAt: serverTimestamp(),
        modules: null, 
        isArchived: false, 
        notes: goalData.notes || null,
        resources: [],
        sharedWith: [],
        ownerName: currentUser?.displayName || currentUser?.email || "Unknown",
      };
      const docRef = await addDoc(collection(db, "goals"), payloadForFirestore);
      return docRef.id;
    } catch (error) {
      console.error("Error adding goal to Firestore:", error);
      toast({ title: t('errorAddingGoalTitle'), description: t('errorAddingGoalDesc'), variant: "destructive"});
      return null;
    }
  }, [currentUser, toast, t, userSettings]);

  const addGoalFromTemplate = useCallback(async (template: GoalTemplate): Promise<string | null> => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInGoal'), variant: "destructive" });
      return null;
    }
    
    const translatedDescription = t(template.titleKey);
    const targetDate = add(new Date(), { months: template.defaultTargetMonths });

    const newModules: GoalModule[] = template.modules.map((modTemplate, modIndex) => {
      const moduleId = `module-${modIndex + 1}-${uuidv4().substring(0, 4)}`;
      return {
        id: moduleId,
        title: t(modTemplate.titleKey),
        description: t(modTemplate.descriptionKey),
        status: "pending",
        suggestedTasks: modTemplate.tasks.map((taskTemplate, taskIndex) => {
          const newTask: SuggestedTask = {
            id: `${moduleId}-task-${taskIndex + 1}`,
            title: t(taskTemplate.titleKey),
            completed: false,
          };
          if (taskTemplate.recurrence) {
            newTask.recurrence = taskTemplate.recurrence;
          }
          return newTask;
        }),
      };
    });

    try {
      const payloadForFirestore = {
        userId: currentUser.uid,
        description: translatedDescription,
        targetDate: targetDate.toISOString(),
        hoursPerWeek: template.defaultHoursPerWeek,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        modules: newModules,
        isArchived: false,
        notes: t(template.descriptionKey),
        resources: [],
        sharedWith: [],
        ownerName: currentUser?.displayName || currentUser?.email || "Unknown",
      };
      const docRef = await addDoc(collection(db, "goals"), payloadForFirestore);
      toast({
        title: t('goalTemplateAddedTitle', "Goal Added from Template!"),
        description: interpolate(t('goalTemplateAddedDesc', `Your new goal "{{description}}" is ready to go.`), { description: translatedDescription.substring(0, 30) }),
      });
      return docRef.id;
    } catch (error) {
      console.error("Error adding goal from template to Firestore:", error);
      toast({ title: t('errorAddingGoalTitle'), description: t('errorAddingGoalDesc'), variant: "destructive"});
      return null;
    }
  }, [currentUser, toast, t, userSettings]);

  const updateGoal = useCallback(async (goalId: string, goalData: Partial<Omit<Goal, "id" | "userId" | "createdAt" | "updatedAt">>) => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) return;
    try {
      const goalDocRef = doc(db, "goals", goalId);
      const { userId, createdAt, updatedAt, ...dataToUpdate } = goalData as any; // Exclude createdAt/updatedAt
       if (dataToUpdate.hasOwnProperty('notes')) { 
        dataToUpdate.notes = dataToUpdate.notes || null;
      }
      await updateDoc(goalDocRef, { ...dataToUpdate, updatedAt: serverTimestamp() });
    } catch (error) {
      console.error("Error updating goal in Firestore:", error);
    }
  }, [currentUser, userSettings]);

  const breakdownGoalAndStore = useCallback(async (goalId: string, language: Locale) => {
    if (userSettings && userSettings.enableGoalFeatures === false) {
        toast({ title: t('featureDisabledTitle', 'Feature Disabled'), description: t('goalFeatureDisabledActionDesc', 'Goal breakdown is disabled.'), variant: "destructive" });
        return;
    }
    let goalToBreakdown = goals.find(g => g.id === goalId) || archivedGoals.find(g => g.id === goalId);

    if (!goalToBreakdown || !currentUser) {
      toast({ title: t('errorGoalNotFoundTitle'), description: t('errorGoalNotFoundDesc'), variant: "destructive"});
      return;
    }
    if (goalToBreakdown.userId !== currentUser.uid) {
        toast({ title: t('authErrorTitle'), description: t('authErrorDescBreakdownForbidden'), variant: "destructive"});
        return;
    }

    setIsLoadingBreakdown(prev => ({ ...prev, [goalId]: true }));
    try {
      const breakdownInput: GoalBreakdownInput = {
        goalDescription: goalToBreakdown.description,
        targetDate: goalToBreakdown.targetDate,
        hoursPerWeek: goalToBreakdown.hoursPerWeek,
        language: language,
      };
      
      const result = await breakdownGoalIntoModules(breakdownInput); 
      
      if (result && result.modules) {
        await updateGoal(goalId, { modules: result.modules });
        const description = interpolate(t('goalBreakdownSuccessDesc'), { goalDescription: goalToBreakdown.description.substring(0,30) });
        toast({ title: t('goalBreakdownSuccessTitle'), description });
      } else {
        throw new Error("AI breakdown failed to return modules.");
      }
    } catch (error: any) {
      console.error("Error breaking down goal:", error);
      let toastTitleKey = 'aiErrorGenericTitle';
      let toastDescKey = 'aiErrorGenericDesc';
      if (error.message?.toLowerCase().includes('429') || error.message?.toLowerCase().includes('quota')) {
        toastTitleKey = 'aiErrorRateLimitTitle'; toastDescKey = 'aiErrorRateLimitDesc';
      } else if (error.message?.toLowerCase().includes('503') || error.message?.toLowerCase().includes('overloaded')) {
        toastTitleKey = 'aiErrorServiceOverloadedTitle'; toastDescKey = 'aiErrorServiceOverloadedDesc';
      }
      toast({ variant: "destructive", title: t(toastTitleKey), description: t(toastDescKey) });
    } finally {
      setIsLoadingBreakdown(prev => ({ ...prev, [goalId]: false }));
    }
  }, [goals, archivedGoals, currentUser, toast, t, updateGoal, userSettings]); 

  const toggleSuggestedTaskCompletion = useCallback(async (goalId: string, moduleId: string, suggestedTaskId: string) => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) return;
  
    let targetGoal: Goal | undefined = goals.find(g => g.id === goalId) || archivedGoals.find(g => g.id === goalId);
        
    if (targetGoal && targetGoal.modules) {
        const newModules = JSON.parse(JSON.stringify(targetGoal.modules)) as GoalModule[];
        const moduleIndex = newModules.findIndex(m => m.id === moduleId);
        if (moduleIndex === -1) return;

        const taskIndex = newModules[moduleIndex].suggestedTasks.findIndex(t => t.id === suggestedTaskId);
        if (taskIndex === -1) return;

        newModules[moduleIndex].suggestedTasks[taskIndex].completed = !newModules[moduleIndex].suggestedTasks[taskIndex].completed;
        
        const allTasksCompleted = newModules[moduleIndex].suggestedTasks.every((task: SuggestedTask) => task.completed);
        const someTasksCompleted = newModules[moduleIndex].suggestedTasks.some((task: SuggestedTask) => task.completed);

        if (allTasksCompleted && newModules[moduleIndex].suggestedTasks.length > 0) {
            newModules[moduleIndex].status = "completed";
        } else if (someTasksCompleted) {
            newModules[moduleIndex].status = "in-progress";
        } else {
            newModules[moduleIndex].status = "pending";
        }
        
        try {
            await updateDoc(doc(db, "goals", goalId), { modules: newModules, updatedAt: serverTimestamp() });
        } catch (error) {
            console.error("Error updating suggested task completion:", error);
            toast({ title: t('errorUpdatingGoalTaskTitle'), description: t('errorUpdatingGoalTaskDesc'), variant: "destructive"});
        }
    }
  }, [currentUser, goals, archivedGoals, toast, t, userSettings]); 
  

  const toggleArchiveGoal = useCallback(async (goalId: string, currentArchivedStatus?: boolean) => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) {
      toast({ title: t('authErrorTitle'), description: t('authErrorDescNotLoggedInArchive'), variant: "destructive" });
      return;
    }
  
    const newArchivedStatus = !currentArchivedStatus;
    try {
      await updateGoal(goalId, { isArchived: newArchivedStatus }); 
      toast({
        title: newArchivedStatus ? t('goalArchivedTitle') : t('goalRestoredTitle'),
        description: newArchivedStatus ? t('goalArchivedDesc') : t('goalRestoredDesc'),
      });
    } catch (error) { 
      console.error("Error toggling goal archive status (in toggleArchiveGoal):", error);
      toast({ title: t('errorArchiveGoalTitle'), description: t('errorArchiveGoalDesc'), variant: "destructive"});
    }
  }, [currentUser, toast, t, updateGoal, userSettings]); 

  const addResourceToGoal = useCallback(async (goalId: string, resourceData: NewResourceData) => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) return;
    const goalRef = doc(db, "goals", goalId);
    const newResource: Resource = {
      ...resourceData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await updateDoc(goalRef, {
        resources: arrayUnion(newResource),
        updatedAt: serverTimestamp()
      });
      toast({ title: t('resourceAddedSuccessTitle'), description: t('resourceAddedSuccessDescGoal') });
    } catch (error) {
      console.error("Error adding resource to goal:", error);
      toast({ title: t('errorAddingResourceTitle'), description: t('errorAddingResourceDesc'), variant: "destructive" });
    }
  }, [currentUser, toast, t, userSettings]);

  const updateResourceInGoal = useCallback(async (goalId: string, resourceId: string, resourceData: NewResourceData) => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) return;
    const goalRef = doc(db, "goals", goalId);
    try {
      let targetGoal = goals.find(g => g.id === goalId) || archivedGoals.find(g => g.id === goalId);
      if (!targetGoal || !targetGoal.resources) throw new Error("Goal or resources not found for update.");

      const updatedResources = targetGoal.resources.map(res => 
        res.id === resourceId ? { ...res, ...resourceData, id: res.id, createdAt: res.createdAt, updatedAt: new Date().toISOString() } : res
      );
      
      await updateDoc(goalRef, { resources: updatedResources, updatedAt: serverTimestamp() });
      toast({ title: t('resourceUpdatedSuccessTitle'), description: t('resourceUpdatedSuccessDesc') });
    } catch (error) {
      console.error("Error updating resource in goal:", error);
      toast({ title: t('errorUpdatingResourceTitle'), description: t('errorUpdatingResourceDesc'), variant: "destructive" });
    }
  }, [currentUser, goals, archivedGoals, toast, t, userSettings]);

  const deleteResourceFromGoal = useCallback(async (goalId: string, resourceId: string) => {
    if (!currentUser || (userSettings && userSettings.enableGoalFeatures === false)) return;
    const goalRef = doc(db, "goals", goalId);
    try {
      let targetGoal = goals.find(g => g.id === goalId) || archivedGoals.find(g => g.id === goalId);
      if (!targetGoal || !targetGoal.resources) throw new Error("Goal or resources not found for deletion.");
      
      const resourceToDelete = targetGoal.resources.find(res => res.id === resourceId);
      if (!resourceToDelete) throw new Error("Resource not found for deletion.");

      await updateDoc(goalRef, {
        resources: arrayRemove(resourceToDelete),
        updatedAt: serverTimestamp()
      });
      toast({ title: t('resourceDeletedSuccessTitle'), description: t('resourceDeletedSuccessDesc') });
    } catch (error) {
      console.error("Error deleting resource from goal:", error);
      toast({ title: t('errorDeletingResourceTitle'), description: t('errorDeletingResourceDesc'), variant: "destructive" });
    }
  }, [currentUser, goals, archivedGoals, toast, t, userSettings]);
  

  return (
    <GoalContext.Provider value={{ 
        goals, archivedGoals, addGoal, addGoalFromTemplate, updateGoal, breakdownGoalAndStore, 
        toggleSuggestedTaskCompletion, toggleArchiveGoal, 
        isLoading, isLoadingArchived, isLoadingBreakdown, setGoals, 
        addResourceToGoal, updateResourceInGoal, deleteResourceFromGoal
    }}>
      {children}
    </GoalContext.Provider>
  );
};

export const useGoals = () => {
  const context = useContext(GoalContext);
  if (context === undefined) {
    throw new Error("useGoals must be used within a GoalProvider");
  }
  return context;
};
