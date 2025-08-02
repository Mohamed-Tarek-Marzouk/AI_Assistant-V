
"use client";

import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useTasks } from '@/contexts/task-context';
import type { Priority } from '@/types';
import { useLanguage } from '@/contexts/language-context';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

export function TasksByPriorityChart() {
  const { tasks, isLoading: tasksLoading } = useTasks();
  const { t, isLoadingTranslations } = useLanguage();

  const priorityChartData = useMemo(() => {
    if (tasksLoading || isLoadingTranslations) return [];

    const completedTasks = tasks.filter(task => task.completed);
    if (completedTasks.length === 0) return [];

    const counts: Record<Priority, number> = { High: 0, Medium: 0, Low: 0 };
    completedTasks.forEach(task => {
      counts[task.priority]++;
    });

    return [
      { name: t('insightsChartPriorityHigh', 'High Priority'), value: counts.High, fill: "hsl(var(--chart-1))" }, 
      { name: t('insightsChartPriorityMedium', 'Medium Priority'), value: counts.Medium, fill: "hsl(var(--chart-2))" }, 
      { name: t('insightsChartPriorityLow', 'Low Priority'), value: counts.Low, fill: "hsl(var(--chart-3))" }, 
    ].filter(item => item.value > 0); 

  }, [tasks, tasksLoading, t, isLoadingTranslations]);

  const chartConfig = useMemo(() => ({
    [t('insightsChartPriorityHigh', 'High Priority')]: {
      label: t('insightsChartPriorityHigh', 'High Priority'),
      color: "hsl(var(--chart-1))",
    },
    [t('insightsChartPriorityMedium', 'Medium Priority')]: {
      label: t('insightsChartPriorityMedium', 'Medium Priority'),
      color: "hsl(var(--chart-2))",
    },
    [t('insightsChartPriorityLow', 'Low Priority')]: {
      label: t('insightsChartPriorityLow', 'Low Priority'),
      color: "hsl(var(--chart-3))",
    },
  } satisfies ChartConfig), [t]);

  if (tasksLoading || isLoadingTranslations) {
    return <Skeleton className="h-full w-full" />;
  }

  if (priorityChartData.length === 0) {
    return <div className="flex items-center justify-center h-full text-muted-foreground">{t('insightsNoCompletedTasksForPriority', "No completed tasks with priority data available.")}</div>;
  }

  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full aspect-square">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart accessibilityLayer>
          <Tooltip
            cursor={false}
            content={<ChartTooltipContent 
                        hideLabel 
                        nameKey="name"
                        formatter={(value, name) => (
                            <div className="flex items-center">
                                <div className="w-2.5 h-2.5 rounded-sm me-2" style={{backgroundColor: chartConfig[name as keyof typeof chartConfig]?.color }}/>
                                <span className="capitalize me-1">{name}:</span>
                                <span className="font-semibold">{value}</span>
                            </div>
                        )}
                    />}
          />
          <Pie
            data={priorityChartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius="80%"
            strokeWidth={2}
            labelLine={false}
            label={({
              cx,
              cy,
              midAngle,
              innerRadius,
              outerRadius,
              value,
              index,
            }) => {
              const RADIAN = Math.PI / 180
              const radius = 25 + innerRadius + (outerRadius - innerRadius)
              const x = cx + radius * Math.cos(-midAngle * RADIAN)
              const y = cy + radius * Math.sin(-midAngle * RADIAN)

              return (
                <text
                  x={x}
                  y={y}
                  className="fill-muted-foreground text-xs"
                  textAnchor={x > cx ? "start" : "end"}
                  dominantBaseline="central"
                >
                  {`${priorityChartData[index].name} (${value})`}
                </text>
              )
            }}
          >
            {priorityChartData.map((entry) => (
              <Cell key={`cell-${entry.name}`} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
