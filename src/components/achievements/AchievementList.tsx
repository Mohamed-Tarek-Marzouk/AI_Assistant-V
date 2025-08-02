
"use client";

import type { AchievementDefinition, UserAchievement } from "@/types";
import { AchievementCard } from "./AchievementCard";
import { useLanguage } from "@/contexts/language-context";
import { Trophy } from "lucide-react";

interface AchievementListProps {
  definitions: AchievementDefinition[];
  unlocked: UserAchievement[];
}

export function AchievementList({ definitions, unlocked }: AchievementListProps) {
  const { t } = useLanguage();

  if (!definitions || definitions.length === 0) {
    return (
      <div className="text-center py-10 border-2 border-dashed rounded-lg">
        <Trophy className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">{t('achNoDefinitions', "No achievements defined yet.")}</p>
      </div>
    );
  }

  // Group achievements by category
  const achievementsByCategory: Record<string, AchievementDefinition[]> = {};
  definitions.forEach(def => {
    if (!achievementsByCategory[def.category]) {
      achievementsByCategory[def.category] = [];
    }
    achievementsByCategory[def.category].push(def);
  });

  const categoryOrder: AchievementDefinition['category'][] = ['tasks', 'goals', 'habits', 'reports', 'journal', 'notes', 'general'];


  return (
    <div className="space-y-8">
      {categoryOrder.map(category => {
        const categoryAchievements = achievementsByCategory[category];
        if (!categoryAchievements || categoryAchievements.length === 0) {
          return null;
        }
        return (
          <div key={category}>
            <h2 className="text-2xl font-bold font-headline mb-4 capitalize border-b pb-2 text-primary">
              {t(`achCategory_${category}` as any, category.charAt(0).toUpperCase() + category.slice(1))}
            </h2>
            <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {categoryAchievements.map((definition) => {
                const userAch = unlocked.find(ua => ua.achievementId === definition.id);
                return (
                  <AchievementCard
                    key={definition.id}
                    definition={definition}
                    unlockedAchievement={userAch}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
