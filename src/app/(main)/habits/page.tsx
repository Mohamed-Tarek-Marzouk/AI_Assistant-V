
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useHabits } from '@/contexts/habit-context';
import type { Habit } from '@/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PlusCircle, TrendingUp } from 'lucide-react';
import { useLanguage } from '@/contexts/language-context';
import { AddHabitDialog } from '@/components/habits/AddHabitDialog';
import { HabitItem } from '@/components/habits/HabitItem';
import { format } from 'date-fns';
import { useUserSettings } from "@/contexts/user-settings-context";
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";

export default function HabitsPage() {
  const { 
    habits, 
    isLoadingHabits, 
    habitLogs,
    isLoadingLogs,
    logHabit, 
    fetchHabitLogsForDay
  } = useHabits();
  const { t, isLoadingTranslations } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();
  const [isAddHabitDialogOpen, setIsAddHabitDialogOpen] = useState(false);

  const todayStr = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  useEffect(() => {
    if (!userSettings?.enableHabits) return;
    fetchHabitLogsForDay(todayStr); 
  }, [fetchHabitLogsForDay, todayStr, userSettings?.enableHabits]);

  useEffect(() => {
    if (!userSettings?.enableHabits || isLoadingHabits || isLoadingLogs || habits.length === 0) return;
    
    const createMissingLogs = async () => {
      for (const habit of habits) {
        const logExists = habitLogs.some(log => log.habitId === habit.id && log.date === todayStr);
        if (!logExists) {
          await logHabit(habit.id, todayStr, false); 
        }
      }
    };
    createMissingLogs();
  }, [habits, habitLogs, isLoadingHabits, isLoadingLogs, todayStr, logHabit, userSettings?.enableHabits]);


  const handleToggleHabitCompletion = useCallback(async (habitId: string, currentCompletedStatus: boolean) => {
    if (!userSettings?.enableHabits) return;
    await logHabit(habitId, todayStr, !currentCompletedStatus);
  }, [logHabit, todayStr, userSettings?.enableHabits]);

  if (isLoadingTranslations || isLoadingSettings || (userSettings?.enableHabits && (isLoadingHabits && habits.length === 0))) {
    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-primary" />
            <Skeleton className="h-10 w-48" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
        </div>
      </div>
    );
  }

  if (!userSettings?.enableHabits) {
    return <FeatureDisabledMessage featureNameKey="featureHabitsDisabledName" defaultFeatureName="Habit Tracker" />;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
           <TrendingUp className="h-8 w-8 text-primary" />
           <h1 className="text-3xl font-bold font-headline tracking-tight">{t('habitTrackerTitle', 'Habit Tracker')}</h1>
        </div>
        <Button onClick={() => setIsAddHabitDialogOpen(true)}>
          <PlusCircle className="me-2 h-4 w-4" />
          {t('habitTrackerAddHabitButton', 'Add New Habit')}
        </Button>
      </div>
      
      <p className="text-muted-foreground">
        {t('habitTrackerSubtitle', "Define your daily habits and track your progress towards building a better routine.")}
      </p>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline text-xl">{t('habitTrackerTodaysHabits', "Today's Habits")}</CardTitle>
          <CardDescription>{t('habitTrackerTodaysHabitsDesc', "Mark your habits as completed for today. Consistency is key!")}</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingHabits && habits.length === 0 ? ( 
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : !isLoadingHabits && habits.length === 0 ? ( 
            <div className="text-center py-10 border-2 border-dashed rounded-lg">
              <TrendingUp className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold font-headline mb-2">{t('habitTrackerNoHabitsDefinedTitle', "No Habits Defined Yet")}</h3>
              <p className="text-muted-foreground">{t('habitTrackerNoHabitsDefinedDesc', "Click 'Add New Habit' to start tracking your first habit.")}</p>
            </div>
          ) : ( 
            <div className="space-y-3">
              {habits.map(habit => {
                const logForToday = habitLogs.find(log => log.habitId === habit.id && log.date === todayStr);
                const isCompletedToday = logForToday?.completed || false;
                const isItemLogLoading = isLoadingLogs && !logForToday; 
                
                return (
                  <HabitItem 
                    key={habit.id} 
                    habit={habit} 
                    isCompleted={isCompletedToday}
                    isLoadingLog={isItemLogLoading} 
                    onToggleComplete={() => handleToggleHabitCompletion(habit.id, isCompletedToday)} 
                  />
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <AddHabitDialog 
        isOpen={isAddHabitDialogOpen}
        onClose={() => setIsAddHabitDialogOpen(false)}
      />
    </div>
  );
}

