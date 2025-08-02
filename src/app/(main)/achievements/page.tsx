
"use client";

import React from 'react';
import { useAchievements } from '@/contexts/achievement-context';
import { AchievementList } from '@/components/achievements/AchievementList';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/contexts/language-context';
import { Award } from 'lucide-react';

export default function AchievementsPage() {
  const { allAchievementDefinitions, unlockedAchievements, isLoadingAchievements } = useAchievements();
  const { t, isLoadingTranslations } = useLanguage();

  if (isLoadingTranslations || isLoadingAchievements) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-2">
          <Award className="h-8 w-8 text-primary" />
          <Skeleton className="h-10 w-1/2" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-lg" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
           <Award className="h-8 w-8 text-primary" />
           <h1 className="text-3xl font-bold font-headline tracking-tight">{t('achievementsPageTitle', 'My Achievements')}</h1>
        </div>
        <p className="text-muted-foreground">
          {t('achievementsPageSubtitle', "Track your progress and celebrate your milestones!")}
        </p>
      </div>
      <AchievementList 
        definitions={allAchievementDefinitions} 
        unlocked={unlockedAchievements} 
      />
    </div>
  );
}
