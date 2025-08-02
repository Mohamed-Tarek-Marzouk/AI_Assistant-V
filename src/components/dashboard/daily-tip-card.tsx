
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Lightbulb, AlertTriangle, WifiOff } from 'lucide-react';
import { generateDailyTip, type DailyTipInput, type DailyTipOutput } from '@/ai/flows/daily-tip-generator';
import { useTasks } from '@/contexts/task-context';
import { useGoals } from '@/contexts/goal-context';
import type { MappedGoalForAI } from '@/types';
import { useLanguage } from '@/contexts/language-context';
import { useToast } from "@/hooks/use-toast";

const DailyTipCardComponent = () => {
  const [tip, setTip] = useState<string | null>(null);
  const [isLoadingTip, setIsLoadingTip] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { tasks, isLoading: tasksLoading } = useTasks();
  const { goals, isLoading: goalsLoading } = useGoals();
  const { t, isLoadingTranslations, locale } = useLanguage();
  const { toast } = useToast();

  const fetchTipCallback = useCallback(async () => {
    setIsLoadingTip(true);
    setError(null);

    const sessionTipKey = `dailyTip-${locale}`;
    const sessionTipDateKey = `dailyTipDate-${locale}`;
    const sessionTip = sessionStorage.getItem(sessionTipKey);
    const sessionTipDate = sessionStorage.getItem(sessionTipDateKey);
    const today = new Date().toDateString();

    if (sessionTip && sessionTipDate === today) {
      setTip(sessionTip);
      setIsLoadingTip(false);
      return;
    }
    
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(t('errorOfflineFeature', "This feature requires an internet connection."));
      setIsLoadingTip(false);
      // No toast here, error is displayed in card
      return;
    }


    const recentTaskTitles = tasks
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(task => task.title);

    const activeGoalsForAI: MappedGoalForAI[] = goals
      .filter(goal => !goal.isArchived && goal.modules && goal.modules.length > 0)
      .map(goal => ({
        goalDescription: goal.description,
        targetDate: goal.targetDate,
        modules: goal.modules!.map(module => ({
          title: module.title,
          description: module.description,
          status: module.status,
          suggestedTasks: module.suggestedTasks.map(st => ({
            title: st.title,
            completed: st.completed,
            recurrence: st.recurrence,
          })),
        })),
      }));

    const input: DailyTipInput = {
      userContextDescription: t('dailyTipUserContextPlaceholder', "User is interested in personal productivity, achieving goals, and skill development (e.g., web development, learning new languages)."),
      recentTaskTitles: recentTaskTitles.length > 0 ? recentTaskTitles : undefined,
      activeGoals: activeGoalsForAI.length > 0 ? activeGoalsForAI : undefined,
      language: locale,
    };

    try {
      const result = await generateDailyTip(input);
      if (result.tip) {
        setTip(result.tip);
        sessionStorage.setItem(sessionTipKey, result.tip);
        sessionStorage.setItem(sessionTipDateKey, today);
      } else {
        setError(t('dailyTipErrorNoTip', "Couldn't generate a tip today. Try again later."));
        setTip(null);
      }
    } catch (e: any) {
      console.error("Error generating daily tip:", e);
      let errorMsgKey = 'aiErrorGenericDesc';
      if (e.message) {
        const lowerCaseMessage = e.message.toLowerCase();
        if (lowerCaseMessage.includes('429') || lowerCaseMessage.includes('quota') || lowerCaseMessage.includes('too many requests')) {
          errorMsgKey = 'aiErrorRateLimitDesc';
        } else if (lowerCaseMessage.includes('503') || lowerCaseMessage.includes('service unavailable') || lowerCaseMessage.includes('overloaded')) {
          errorMsgKey = 'aiErrorServiceOverloadedDesc';
        } else if (typeof navigator !== 'undefined' && !navigator.onLine) { // Check again
            errorMsgKey = 'errorOfflineFeature';
        }
      }
      setError(t(errorMsgKey, "Failed to get daily tip. Please try again."));
      setTip(null);
    } finally {
      setIsLoadingTip(false);
    }
  }, [tasks, goals, t, locale, toast]);

  useEffect(() => {
    if (tasksLoading || goalsLoading || isLoadingTranslations) {
      if (!isLoadingTip) setIsLoadingTip(true);
      return; 
    }
    fetchTipCallback();
  }, [tasksLoading, goalsLoading, isLoadingTranslations, fetchTipCallback]);


  if (tasksLoading || goalsLoading || isLoadingTranslations) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <Skeleton className="h-6 w-3/4 mb-1" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Lightbulb className="h-6 w-6 text-primary" />
          <CardTitle className="font-headline text-xl">{t('dailyTipTitle', "Today's Tip / Idea")}</CardTitle>
        </div>
        <CardDescription>{t('dailyTipDescription', "A little inspiration for your day!")}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoadingTip && !error && (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        )}
        {error && ( 
          <div className="flex items-center gap-2 text-destructive">
            {error === t('errorOfflineFeature', "This feature requires an internet connection.") ? <WifiOff className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
            <p className="text-sm">{error}</p>
          </div>
        )}
        {!isLoadingTip && !error && tip && (
          <p className="text-sm text-muted-foreground italic">"{tip}"</p>
        )}
        {!isLoadingTip && !error && !tip && (
            <p className="text-sm text-muted-foreground">{t('dailyTipNoTipAvailable', "No tip available at the moment. Check back later!")}</p>
        )}
      </CardContent>
    </Card>
  );
};

export const DailyTipCard = React.memo(DailyTipCardComponent);

    
