
"use client";

import type { AchievementDefinition, UserAchievement } from "@/types";
import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { CheckCircle, Lock, Award, Trophy, CheckSquare, ListChecks, ClipboardCheck, Flame, Sparkles, ClipboardList, Files, BookOpenText, StickyNote, Milestone } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface AchievementCardProps {
  definition: AchievementDefinition;
  unlockedAchievement?: UserAchievement;
}

// Helper to get Lucide icon component from string name
const getIconComponent = (iconName: string): React.ElementType => {
  const icons: { [key: string]: React.ElementType } = {
    Award, Trophy, CheckSquare, ListChecks, ClipboardCheck, Flame, Sparkles, ClipboardList, Files, CheckCircle, Lock, BookOpenText, StickyNote, Milestone
  };
  return icons[iconName] || Award; // Default to Award icon if not found
};

export function AchievementCard({ definition, unlockedAchievement }: AchievementCardProps) {
  const { t } = useLanguage();
  const isUnlocked = !!unlockedAchievement;
  const IconComponent = getIconComponent(definition.icon);

  return (
    <Card 
      className={cn(
        "shadow-md hover:shadow-lg transition-all duration-300 flex flex-col h-full",
        isUnlocked ? "border-green-500 bg-green-50 dark:bg-green-900/20" : "bg-card opacity-70 hover:opacity-100"
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className={cn("text-md font-headline flex items-center gap-2", isUnlocked ? "text-green-700 dark:text-green-400" : "text-foreground")}>
            <IconComponent className={cn("h-5 w-5", isUnlocked ? "text-green-600 dark:text-green-500" : "text-muted-foreground")} />
            {t(definition.titleKey, definition.titleKey.replace(/_/g, ' ').replace('ach', '').replace('Title', '').trim())}
          </CardTitle>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="cursor-default">
                  {isUnlocked ? (
                    <CheckCircle className="h-6 w-6 text-green-500" />
                  ) : (
                    <Lock className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{isUnlocked ? t('achStatusUnlocked', "Unlocked") : t('achStatusLocked', "Locked")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        <p className={cn("text-xs", isUnlocked ? "text-green-600 dark:text-green-500" : "text-muted-foreground")}>
          {t(definition.descriptionKey, "Description for " + definition.titleKey)}
        </p>
      </CardContent>
      {isUnlocked && unlockedAchievement?.unlockedAt && (
        <CardFooter className="text-xs pt-3 border-t mt-auto">
          <p className={cn("text-green-700 dark:text-green-400")}>
            {t('achUnlockedOn', "Unlocked on:")} {format(parseISO(unlockedAchievement.unlockedAt), "PPP")}
          </p>
        </CardFooter>
      )}
    </Card>
  );
}
