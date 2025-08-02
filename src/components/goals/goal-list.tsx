
"use client";

import type { Goal } from "@/types";
import { GoalCard } from "./goal-card";
import { useLanguage } from "@/contexts/language-context";
import { Target, Archive } from "lucide-react";

interface GoalListProps {
  goals: Goal[];
  listType: "active" | "archived";
}

export function GoalList({ goals, listType }: GoalListProps) {
  const { t } = useLanguage();

  const emptyStateTitle = listType === "active" 
    ? t('noGoalsYetTitle', "No Active Goals Yet") 
    : t('noArchivedGoalsTitle', "No Archived Goals Yet");
  
  const emptyStateDescription = listType === "active"
    ? t('noGoalsYetDescription', "Use the form above to add your first long-term goal and start your journey!")
    : t('noArchivedGoalsDescription', "You haven't archived any goals. Active goals can be archived from their card menu.");

  const Icon = listType === "active" ? Target : Archive;

  if (goals.length === 0) {
    return (
      <div className="mt-8 text-center py-10 border-2 border-dashed rounded-lg">
        <Icon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-xl font-semibold font-headline mb-2">{emptyStateTitle}</h3>
        <p className="text-muted-foreground">{emptyStateDescription}</p>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-6">
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((goal) => (
          <GoalCard key={goal.id} goal={goal} />
        ))}
      </div>
    </div>
  );
}
