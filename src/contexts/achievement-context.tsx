
"use client";

import type { AchievementDefinition, AchievementId, UserAchievement } from "@/types";
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./auth-context";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "./language-context";
import { ACHIEVEMENT_DEFINITIONS } from "@/config/achievements";
import { interpolate } from "@/lib/utils";
import { useTasks } from "./task-context";
import { useGoals } from "./goal-context";
import { useHabits } from "./habit-context";
import { useJournal } from "./journal-context";
import { useNotes } from "./notes-context";
import { isSameDay, subDays, parseISO, differenceInDays, startOfDay } from 'date-fns';

const ACHIEVEMENTS_SESSION_KEY = "zenith-unlocked-achievements";

interface AchievementContextType {
  allAchievementDefinitions: AchievementDefinition[];
  unlockedAchievements: UserAchievement[];
  isLoadingAchievements: boolean;
  unlockAchievement: (achievementId: AchievementId) => Promise<void>;
  isAchievementUnlocked: (achievementId: AchievementId) => boolean;
}

const AchievementContext = createContext<AchievementContextType | undefined>(undefined);

export const AchievementProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [allAchievementDefinitions] = useState<AchievementDefinition[]>(ACHIEVEMENT_DEFINITIONS);
  const [unlockedAchievements, setUnlockedAchievements] = useState<UserAchievement[]>([]);
  const [isLoadingAchievements, setIsLoadingAchievements] = useState(true);

  // Data from other contexts
  const { tasks, isLoading: isLoadingTasks } = useTasks();
  const { goals, isLoading: isLoadingGoals } = useGoals();
  const { habits, habitLogs, isLoadingHabits, isLoadingLogs } = useHabits();
  const { journalEntries, isLoadingEntries: isLoadingJournal } = useJournal();
  const { notes, isLoadingNotes } = useNotes();
  
  // Load achievements from session storage on mount
  useEffect(() => {
    if (!currentUser) {
        setIsLoadingAchievements(false);
        return;
    }
    try {
      const storedData = sessionStorage.getItem(ACHIEVEMENTS_SESSION_KEY);
      if (storedData) {
        setUnlockedAchievements(JSON.parse(storedData));
      }
    } catch (error) {
      console.error("Failed to parse achievements from session storage:", error);
      sessionStorage.removeItem(ACHIEVEMENTS_SESSION_KEY);
    }
    setIsLoadingAchievements(false);
  }, [currentUser]);
  
  const isAchievementUnlocked = useCallback((achievementId: AchievementId): boolean => {
    return unlockedAchievements.some(ach => ach.achievementId === achievementId);
  }, [unlockedAchievements]);

  const unlockAchievement = useCallback(async (achievementId: AchievementId): Promise<void> => {
    if (!currentUser?.uid || isAchievementUnlocked(achievementId)) {
      return;
    }

    const definition = allAchievementDefinitions.find(def => def.id === achievementId);
    if (!definition) {
      return;
    }

    const newAchievement: UserAchievement = {
      userId: currentUser.uid,
      achievementId: achievementId,
      unlockedAt: new Date().toISOString(),
    };
    
    // Optimistic UI update and save to session storage
    setUnlockedAchievements(prev => {
        const newState = [...prev, newAchievement];
        try {
            sessionStorage.setItem(ACHIEVEMENTS_SESSION_KEY, JSON.stringify(newState));
        } catch (error) {
            console.error("Failed to save achievements to session storage:", error);
        }
        return newState;
    });

    const achievementTitle = t(definition.titleKey, definition.titleKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()));
    toast({
      title: t('achUnlockedToastTitle', "Achievement Unlocked!"),
      description: interpolate(t('achUnlockedToastDesc', "You've earned: {{achievementTitle}}"), { achievementTitle }),
      duration: 5000,
    });
    
  }, [currentUser?.uid, isAchievementUnlocked, allAchievementDefinitions, toast, t]);

  // Main effect to check for all unlockable achievements
  useEffect(() => {
    const isAnyDataLoading = isLoadingAchievements || isLoadingTasks || isLoadingGoals || isLoadingHabits || isLoadingLogs || isLoadingJournal || isLoadingNotes;
    if (isAnyDataLoading) return;
    
    // --- Check Task Achievements ---
    const completedTasks = tasks.filter(task => task.completed);
    if (completedTasks.length >= 1) unlockAchievement('COMPLETED_1_TASK');
    if (completedTasks.length >= 3) unlockAchievement('COMPLETED_3_TASKS');
    if (completedTasks.length >= 5) unlockAchievement('COMPLETED_5_TASKS');

    // --- Check Goal Achievements ---
    const completedGoals = goals.filter(goal => goal.status === 'completed');
    if (completedGoals.length >= 1) unlockAchievement('FIRST_GOAL_COMPLETED');
    
    // --- Check Habit Streaks ---
    const checkHabitStreaks = () => {
      const alreadyUnlocked3Day = isAchievementUnlocked('HABIT_STREAK_3_DAYS');
      const alreadyUnlocked7Day = isAchievementUnlocked('HABIT_STREAK_7_DAYS');
      if (alreadyUnlocked3Day && alreadyUnlocked7Day) return;

      for (const habit of habits) {
        const relevantLogs = habitLogs.filter(log => log.habitId === habit.id && log.completed).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if (relevantLogs.length === 0) continue;

        const today = startOfDay(new Date());
        const yesterday = subDays(today, 1);
        const latestLogDate = startOfDay(parseISO(relevantLogs[0].date));
        if (!isSameDay(latestLogDate, today) && !isSameDay(latestLogDate, yesterday)) continue;

        let currentStreak = 1;
        for (let i = 0; i < relevantLogs.length - 1; i++) {
          const currentLogDate = startOfDay(parseISO(relevantLogs[i].date));
          const previousLogDate = startOfDay(parseISO(relevantLogs[i + 1].date));
          if (differenceInDays(currentLogDate, previousLogDate) === 1) {
            currentStreak++;
          } else {
            break;
          }
        }
        
        if (!alreadyUnlocked3Day && currentStreak >= 3) unlockAchievement('HABIT_STREAK_3_DAYS');
        if (!alreadyUnlocked7Day && currentStreak >= 7) unlockAchievement('HABIT_STREAK_7_DAYS');
      }
    };
    checkHabitStreaks();

    // --- Check Journal Achievements ---
    if (journalEntries.length >= 1) unlockAchievement('JOURNAL_ENTRY_1');

    // --- Check Note Achievements ---
    if (notes.length >= 1) unlockAchievement('NOTE_CREATED_1');

    // --- Check Report Achievements ---
    const reportCount = parseInt(sessionStorage.getItem('generatedReportCount') || '0', 10) || 0;
    if (reportCount >= 1) unlockAchievement('GENERATED_1_REPORT');
    if (reportCount >= 3) unlockAchievement('GENERATED_3_REPORTS');

  }, [
    tasks, goals, habits, habitLogs, journalEntries, notes,
    isLoadingTasks, isLoadingGoals, isLoadingHabits, isLoadingLogs, isLoadingJournal, isLoadingNotes,
    unlockAchievement, isLoadingAchievements, isAchievementUnlocked
  ]);

  // Listener for report generation
   useEffect(() => {
    const handleStatsUpdate = () => {
      const reportCount = parseInt(sessionStorage.getItem('generatedReportCount') || '0', 10) || 0;
      if (reportCount >= 1) unlockAchievement('GENERATED_1_REPORT');
      if (reportCount >= 3) unlockAchievement('GENERATED_3_REPORTS');
    };
    window.addEventListener('statsUpdated', handleStatsUpdate);
    return () => window.removeEventListener('statsUpdated', handleStatsUpdate);
  }, [unlockAchievement]);


  return (
    <AchievementContext.Provider value={{ 
        allAchievementDefinitions, 
        unlockedAchievements, 
        isLoadingAchievements, 
        unlockAchievement,
        isAchievementUnlocked
    }}>
      {children}
    </AchievementContext.Provider>
  );
};

export const useAchievements = () => {
  const context = useContext(AchievementContext);
  if (context === undefined) {
    throw new Error("useAchievements must be used within an AchievementProvider");
  }
  return context;
};
