
"use client";

import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useTasks } from '@/contexts/task-context';
import { useLanguage } from '@/contexts/language-context';
import { Skeleton } from '@/components/ui/skeleton';
import { format, subDays, parseISO, isSameDay } from 'date-fns';
import { arSA, enUS } from 'date-fns/locale'; 
import { ChartContainer, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { cn } from '@/lib/utils';

const chartConfig = {
  tasksCompleted: {
    label: "Tasks Completed", 
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;


export function TasksCompletedChart() {
  const { tasks, isLoading: tasksLoading } = useTasks();
  const { t, locale, isLoadingTranslations } = useLanguage();

  const dataLast7Days = useMemo(() => {
    if (tasksLoading || isLoadingTranslations) return [];

    const today = new Date();
    const dailyData = Array.from({ length: 7 }).map((_, i) => {
      const date = subDays(today, 6 - i); 
      return {
        name: format(date, 'MMM d', { locale: locale === 'ar' ? arSA : enUS }), 
        fullDate: format(date, 'yyyy-MM-dd'), 
        [t('insightsTasksCompletedChartSeriesName', "Tasks")]: 0, 
      };
    });

    tasks.forEach(task => {
      if (task.completed && task.completedAt) {
        const completedDate = parseISO(task.completedAt);
        const dayEntry = dailyData.find(d => isSameDay(parseISO(d.fullDate), completedDate));
        if (dayEntry) {
          dayEntry[t('insightsTasksCompletedChartSeriesName', "Tasks")] += 1;
        }
      }
    });
    return dailyData;
  }, [tasks, tasksLoading, t, locale, isLoadingTranslations]);

  const seriesName = useMemo(() => t('insightsTasksCompletedChartSeriesName', "Tasks"), [t]);
  const localizedChartConfig = useMemo(() => ({
    [seriesName]: {
      label: t('insightsTasksCompletedChartLabel', "Tasks Completed"),
      color: chartConfig.tasksCompleted.color,
    }
  }), [t, seriesName]);


  if (tasksLoading || isLoadingTranslations) {
    return <Skeleton className="h-full w-full" />;
  }

  if (dataLast7Days.length === 0 || dataLast7Days.every(d => d[seriesName] === 0)) {
    return <div className="flex items-center justify-center h-full text-muted-foreground">{t('insightsNoTasksCompleted7Days', "No tasks completed in the last 7 days.")}</div>;
  }

  return (
    <ChartContainer config={localizedChartConfig} className="min-h-[200px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart 
          accessibilityLayer 
          data={dataLast7Days} 
          margin={{ top: 5, right: locale === 'ar' ? 25 : 5, left: locale === 'ar' ? 5 : -15, bottom: 5 }} 
          dir={locale === 'ar' ? 'rtl' : 'ltr'}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            fontSize={12}
            reversed={locale === 'ar'} 
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            fontSize={12}
            allowDecimals={false}
            orientation={locale === 'ar' ? 'right' : 'left'} 
          />
          <Tooltip
            cursor={false}
            content={<ChartTooltipContent 
                        indicator="dot" 
                        labelKey="name" 
                        nameKey={seriesName}
                        formatter={(value, name, props) => (
                            <div className="flex flex-col">
                                <span className="font-semibold">{props.payload.name}</span>
                                <span>{`${localizedChartConfig[seriesName]?.label}: ${value}`}</span>
                            </div>
                        )}
                    />}
          />
          <Bar 
            dataKey={seriesName} 
            radius={4}
            fill="var(--color-tasksCompleted)"
            className={cn("fill-[var(--primary)]")} 
          >
            {dataLast7Days.map((entry, index) => (
                 <Cell key={`cell-${index}`} fill={localizedChartConfig[seriesName]?.color || "hsl(var(--primary))"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
