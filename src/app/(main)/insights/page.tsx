
"use client";

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/contexts/language-context';
import { Skeleton } from '@/components/ui/skeleton';
import { CalendarCheck, Activity, PieChart as PieChartIcon, CheckSquare, BarChart3 as BarChart3Icon } from 'lucide-react'; 
import { TasksCompletedChart } from '@/components/insights/tasks-completed-chart';
import { MostProductiveDaysChart } from '@/components/insights/most-productive-days-chart';
import { GoalsStatusChart } from '@/components/insights/goals-status-chart';
import { TasksByPriorityChart } from '@/components/insights/tasks-by-priority-chart';
import { useUserSettings } from "@/contexts/user-settings-context";
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";

export default function InsightsPage() {
  const { t, isLoadingTranslations } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();

  if (isLoadingTranslations || isLoadingSettings) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-2">
          <BarChart3Icon className="h-8 w-8 text-primary" />
          <Skeleton className="h-10 w-1/2" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full lg:col-span-1" />
        </div>
      </div>
    );
  }

  if (!userSettings?.enableInsights) {
    return <FeatureDisabledMessage featureNameKey="featureInsightsDisabledName" defaultFeatureName="Productivity Insights" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <BarChart3Icon className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold font-headline tracking-tight">{t('insightsPageTitle', 'Productivity Insights')}</h1>
        </div>
        <p className="text-muted-foreground">
          {t('insightsPageDescription', 'Visualize your progress, identify patterns, and gain insights into your productivity.')}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-6 w-6 text-blue-500" />
              <CardTitle className="font-headline text-xl">{t('insightsTasksCompletedTitle', 'Tasks Completed Over Time')}</CardTitle>
            </div>
            <CardDescription>{t('insightsTasksCompletedDescLast7Days', 'Number of tasks completed each day over the last 7 days.')}</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] ps-0">
            <TasksCompletedChart />
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-6 w-6 text-green-500" />
              <CardTitle className="font-headline text-xl">{t('insightsMostProductiveDaysTitle', 'Most Productive Days')}</CardTitle>
            </div>
            <CardDescription>{t('insightsMostProductiveDaysDesc', 'Identify which days of the week you complete the most tasks.')}</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] ps-0">
            <MostProductiveDaysChart />
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <PieChartIcon className="h-6 w-6 text-purple-500" />
              <CardTitle className="font-headline text-xl">{t('insightsGoalStatusTitle', 'Goal Status Overview')}</CardTitle>
            </div>
            <CardDescription>{t('insightsGoalStatusDesc', 'A visual breakdown of your active and archived goals.')}</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] ps-0">
            <GoalsStatusChart />
          </CardContent>
        </Card>

        <Card className="shadow-lg"> 
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckSquare className="h-6 w-6 text-orange-500" />
              <CardTitle className="font-headline text-xl">{t('insightsTasksByPriorityTitle', 'Task Completion by Priority')}</CardTitle>
            </div>
            <CardDescription>{t('insightsTasksByPriorityDesc', 'Distribution of your completed tasks by priority level.')}</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] ps-0">
            <TasksByPriorityChart />
          </CardContent>
        </Card>
       
       <Card className="shadow-lg md:col-span-2 lg:col-span-3"> 
          <CardHeader>
            <CardTitle className="font-headline text-xl">{t('insightsMoreComingSoonTitle', 'More Insights Coming Soon!')}</CardTitle>
            <CardDescription>{t('insightsMoreComingSoonDesc', 'We are working on adding more detailed analytics and reports to help you understand your productivity better. Stay tuned!')}</CardDescription>
          </CardHeader>
           <CardContent className="h-24 flex items-center justify-center">
            <p className="text-muted-foreground text-sm">{t('chartPlaceholderText', 'More charts and data visualizations are planned!')}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
