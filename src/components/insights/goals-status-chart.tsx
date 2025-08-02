
"use client";

import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useGoals } from '@/contexts/goal-context';
import { useLanguage } from '@/contexts/language-context';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"; 

export function GoalsStatusChart() {
  const { goals: activeGoals, archivedGoals, isLoading: goalsLoading, isLoadingArchived } = useGoals();
  const { t, isLoadingTranslations } = useLanguage();

  const chartData = useMemo(() => {
    if (goalsLoading || isLoadingArchived || isLoadingTranslations) return [];
    
    return [
      { name: t('insightsChartActiveGoals', 'Active Goals'), value: activeGoals.length, fill: "hsl(var(--chart-1))" },
      { name: t('insightsChartArchivedGoals', 'Archived Goals'), value: archivedGoals.length, fill: "hsl(var(--chart-4))" },
    ].filter(item => item.value > 0); 
  }, [activeGoals, archivedGoals, goalsLoading, isLoadingArchived, t, isLoadingTranslations]);


  const chartConfig = useMemo(() => ({
    [t('insightsChartActiveGoals', 'Active Goals')]: {
      label: t('insightsChartActiveGoals', 'Active Goals'),
      color: "hsl(var(--chart-1))",
    },
    [t('insightsChartArchivedGoals', 'Archived Goals')]: {
      label: t('insightsChartArchivedGoals', 'Archived Goals'),
      color: "hsl(var(--chart-4))",
    },
  } satisfies ChartConfig), [t]);


  if (goalsLoading || isLoadingArchived || isLoadingTranslations) {
    return <Skeleton className="h-full w-full" />;
  }

  if (chartData.length === 0) {
    return <div className="flex items-center justify-center h-full text-muted-foreground">{t('insightsNoGoalDataForStatus', "No goal data available to display status.")}</div>;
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
                                <div className="w-2.5 h-2.5 rounded-sm me-2" style={{backgroundColor: chartConfig[name as keyof typeof chartConfig]?.color}}/>
                                <span className="capitalize me-1">{name}:</span>
                                <span className="font-semibold">{value}</span>
                            </div>
                        )}
                    />}
          />
          <Pie
            data={chartData}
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
                  {`${chartData[index].name} (${value})`}
                </text>
              )
            }}
          >
            {chartData.map((entry) => (
              <Cell key={`cell-${entry.name}`} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
