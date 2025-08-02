
"use client";

import type { Habit } from "@/types";
import React from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from "@/contexts/language-context";

interface HabitItemProps {
  habit: Habit;
  isCompleted: boolean;
  isLoadingLog: boolean; // To show loading state for this specific item's log
  onToggleComplete: () => void;
  // onEdit?: (habitId: string) => void; // Future: For editing habit definition
  // onDelete?: (habitId: string) => void; // Future: For deleting habit definition
}

export function HabitItem({ habit, isCompleted, isLoadingLog, onToggleComplete }: HabitItemProps) {
  const { t } = useLanguage();

  return (
    <div 
      className={cn(
        "flex items-center justify-between p-3 border rounded-lg transition-colors duration-200",
        isCompleted ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700" : "bg-card hover:bg-muted/50",
        isLoadingLog && "opacity-70 pointer-events-none"
      )}
    >
      <label 
        htmlFor={`habit-${habit.id}`} 
        className={cn(
          "flex-grow text-sm font-medium cursor-pointer", 
          isCompleted && "line-through text-muted-foreground"
        )}
      >
        {habit.name}
      </label>
      <div className="flex items-center">
        {isLoadingLog ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary me-2" />
        ) : (
          <Checkbox
            id={`habit-${habit.id}`}
            checked={isCompleted}
            onCheckedChange={onToggleComplete}
            aria-label={t('habitItemToggleAriaLabel', { habitName: habit.name, status: isCompleted ? 'incomplete' : 'complete' } as any)}
            className="h-5 w-5 me-2"
          />
        )}
        <span className="text-xs text-muted-foreground">
          {isCompleted ? t('habitItemCompletedStatus', "Done!") : t('habitItemMarkCompleteButton', "Mark Done")}
        </span>
      </div>
      {/* Future: Edit/Delete buttons
      <div className="ms-2">
        <Button variant="ghost" size="icon" onClick={() => onEdit?.(habit.id)} className="h-7 w-7">
          <Edit3 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onDelete?.(habit.id)} className="h-7 w-7 text-destructive hover:text-destructive/90">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      */}
    </div>
  );
}
