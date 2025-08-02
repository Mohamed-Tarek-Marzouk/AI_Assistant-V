
"use client";

import React, { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, Lightbulb, Wand2, WifiOff } from 'lucide-react';
import { suggestDailyTasks, type SuggestDailyTasksInput } from '@/ai/flows/daily-task-generator';
import { useTasks } from '@/contexts/task-context';
import { useGoals } from '@/contexts/goal-context';
import type { MappedGoalForAI } from '@/types';
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from '@/contexts/language-context';
import { interpolate } from '@/lib/utils'; 

const suggestTasksSchema = z.object({
  userDescription: z.string().min(10, "Please provide a brief description of your role and responsibilities (min 10 characters)."),
});

type SuggestTasksFormData = z.infer<typeof suggestTasksSchema>;

export function AiTaskSuggester() {
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedTasks, setSuggestedTasks] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { tasks: pastTasksFromContext, addTask } = useTasks();
  const { goals } = useGoals();
  const { toast } = useToast();
  const { t, locale } = useLanguage();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SuggestTasksFormData>({
    resolver: zodResolver(suggestTasksSchema),
  });

  const onSubmit = useCallback(async (data: SuggestTasksFormData) => {
    setIsLoading(true);
    setError(null);
    setSuggestedTasks([]);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(t('errorOfflineFeature', "This feature requires an internet connection."));
      setIsLoading(false);
      toast({
        variant: "destructive",
        title: t('errorOfflineTitle', "Offline"),
        description: t('errorOfflineFeature', "This feature requires an internet connection."),
      });
      return;
    }

    const pastTaskTitles = pastTasksFromContext.slice(0, 10).map(task => task.title);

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

    const input: SuggestDailyTasksInput = {
      userDescription: data.userDescription,
      pastTasks: pastTaskTitles,
      currentTime: new Date().toISOString(),
      activeGoals: activeGoalsForAI.length > 0 ? activeGoalsForAI : undefined,
      language: locale,
    };

    try {
      const result = await suggestDailyTasks(input);
      if (result.suggestedTasks && result.suggestedTasks.length > 0) {
        setSuggestedTasks(result.suggestedTasks);
      } else {
        setError(t('aiTaskSuggesterErrorNoSuggestions', "AI couldn't suggest any tasks based on the input. Try refining your description or adding/breaking down goals."));
      }
    } catch (e: any) {
      console.error("Error suggesting tasks:", e);
      let toastTitleKey = 'aiErrorGenericTitle';
      let toastDescKey = 'aiErrorGenericDesc';
      if (e.message) {
          const lowerCaseMessage = e.message.toLowerCase();
          if (lowerCaseMessage.includes('429') || lowerCaseMessage.includes('quota') || lowerCaseMessage.includes('too many requests')) {
              toastTitleKey = 'aiErrorRateLimitTitle';
              toastDescKey = 'aiErrorRateLimitDesc';
          } else if (lowerCaseMessage.includes('503') || lowerCaseMessage.includes('service unavailable') || lowerCaseMessage.includes('overloaded')) {
              toastTitleKey = 'aiErrorServiceOverloadedTitle';
              toastDescKey = 'aiErrorServiceOverloadedDesc';
          } else if (typeof navigator !== 'undefined' && !navigator.onLine) { // Check again in case connection dropped during call
              toastTitleKey = 'errorOfflineTitle';
              toastDescKey = 'errorOfflineFeature';
          }
      }
      setError(t(toastDescKey, "Failed to get task suggestions. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }, [pastTasksFromContext, goals, locale, t, toast]);

  const handleAddSuggestedTask = useCallback(async (taskTitle: string) => {
    await addTask({ title: taskTitle, priority: "Medium" });
    const description = interpolate(t('aiTaskSuggesterTaskAddedDesc'), { taskTitle });
    toast({
      title: t('aiTaskSuggesterTaskAddedTitle', "Task Added"),
      description: description,
    });
    setSuggestedTasks(current => current.filter(t => t !== taskTitle));
  }, [addTask, t, toast]);

  return (
    <Card className="w-full shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Wand2 className="h-6 w-6 text-primary" />
          <CardTitle className="font-headline text-xl">{t('aiTaskSuggesterTitle', 'AI Task Suggester')}</CardTitle>
        </div>
        <CardDescription>{t('aiTaskSuggesterDescription', "Get daily task suggestions based on your role, past activity, and long-term goals.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="userDescription">{t('aiTaskSuggesterUserDescriptionLabel', "Your Role & Responsibilities")}</Label>
            <Textarea
              id="userDescription"
              {...register("userDescription")}
              placeholder={t('aiTaskSuggesterUserDescriptionPlaceholder', "e.g., Software engineer working on frontend features, leading a small team, and mentoring junior developers.")}
              className="min-h-[100px]"
            />
            {errors.userDescription && <p className="text-sm text-destructive mt-1">{errors.userDescription.message}</p>}
          </div>
          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
                {t('aiTaskSuggesterButtonLoading', 'Suggesting...')}
              </>
            ) : (
              <>
                <Lightbulb className="me-2 h-4 w-4" />
                {t('aiTaskSuggesterButtonSuggest', 'Suggest Tasks')}
              </>
            )}
          </Button>
        </form>

        {error && (
          <Alert variant="destructive" className="mt-4">
            {error === t('errorOfflineFeature', "This feature requires an internet connection.") ? <WifiOff className="h-5 w-5 me-2 inline-block" /> : null}
            <AlertTitle>{error === t('errorOfflineFeature') ? t('errorOfflineTitle') : t('errorTitle', 'Error')}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {suggestedTasks.length > 0 && (
          <div className="mt-6 space-y-3">
            <h4 className="text-md font-semibold font-headline">{t('aiTaskSuggesterResultsTitle', 'Suggested Tasks:')}</h4>
            <ul className="list-disc list-inside space-y-2 rounded-md border p-3 bg-accent/20">
              {suggestedTasks.map((task, index) => (
                <li key={index} className="flex justify-between items-center text-sm">
                  <span>{task}</span>
                  <Button size="sm" variant="outline" onClick={() => handleAddSuggestedTask(task)}>
                    {t('aiTaskSuggesterAddButton', 'Add to List')}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">{t('aiTaskSuggesterFooterNote', 'AI suggestions are based on the information you provide and general patterns.')}</p>
      </CardFooter>
    </Card>
  );
}

    