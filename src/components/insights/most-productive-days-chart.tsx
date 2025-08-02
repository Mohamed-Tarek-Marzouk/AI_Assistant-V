
"use client";

import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useTasks } from '@/contexts/task-context';
import { useLanguage } from '@/contexts/language-context';
import { Skeleton } from '@/components/ui/skeleton';
import { format, parseISO, getDay, setDay } from 'date-fns';
import { arSA, enUS } from 'date-fns/locale';
import { ChartContainer, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { cn } from '@/lib/utils';

const chartConfig = {
  tasks: { 
    label: "Tasks Completed", 
    color: "hsl(var(--chart-2))", 
  },
} satisfies ChartConfig;

export function MostProductiveDaysChart() {
  const { tasks, isLoading: tasksLoading } = useTasks();
  const { t, locale, isLoadingTranslations } = useLanguage();

  const seriesName = useMemo(() => t('insightsMostProductiveDaysChartSeriesName', 'Tasks'), [t]);

  const localizedChartConfig = useMemo(() => ({
    [seriesName]: {
      label: t('insightsMostProductiveDaysChartLabel', chartConfig.tasks.label),
      color: chartConfig.tasks.color,
    }
  }), [t, seriesName]);

  const dataByDayOfWeek = useMemo(() => {
    if (tasksLoading || isLoadingTranslations) return [];

    const dateFnsLocale = locale === 'ar' ? arSA : enUS;
    
    const dayStats = Array(7).fill(null).map((_, index) => {
      const dayDate = setDay(new Date(), index); 
      return {
        name: format(dayDate, 'eee', { locale: dateFnsLocale }), 
        dayIndex: index, 
        [seriesName]: 0,
      };
    });

    let hasCompletions = false;
    tasks.forEach(task => {
      if (task.completed && task.completedAt) {
        const completedDate = parseISO(task.completedAt);
        const dayOfWeek = getDay(completedDate); 
        const dayEntry = dayStats.find(d => d.dayIndex === dayOfWeek);
        if (dayEntry) {
          dayEntry[seriesName] += 1;
          hasCompletions = true;
        }
      }
    });
    
    return hasCompletions ? dayStats : [];

  }, [tasks, tasksLoading, t, locale, isLoadingTranslations, seriesName]);


  if (tasksLoading || isLoadingTranslations) {
    return <Skeleton className="h-full w-full" />;
  }

  if (dataByDayOfWeek.length === 0) {
    return <div className="flex items-center justify-center h-full text-muted-foreground">{t('insightsNoTaskDataForProductiveDays', "No task completion data available to determine most productive days.")}</div>;
  }

  return (
    <ChartContainer config={localizedChartConfig} className="min-h-[200px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart 
          accessibilityLayer 
          data={dataByDayOfWeek} 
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
          >
            {dataByDayOfWeek.map((entry, index) => (
                 <Cell key={`cell-${index}`} fill={localizedChartConfig[seriesName]?.color || "hsl(var(--chart-2))"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
