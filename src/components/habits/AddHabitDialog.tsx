
"use client";

import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, PlusCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/language-context';
import { useHabits } from '@/contexts/habit-context';
import { useGoals } from '@/contexts/goal-context';
import type { NewHabitData, Goal } from '@/types';
import { useUserSettings } from '@/contexts/user-settings-context'; 

const getHabitSchema = (t: Function) => z.object({
  name: z.string().min(1, { message: t('habitFormValidationNameRequired', "Habit name is required.") }).max(100, { message: t('habitFormValidationNameMaxLen', "Habit name cannot exceed 100 characters.") }),
  goalId: z.string().optional(),
});

type HabitFormData = z.infer<ReturnType<typeof getHabitSchema>>;

interface AddHabitDialogProps {
  isOpen: boolean;
  onClose: () => void;
  defaultGoalId?: string;
}

export function AddHabitDialog({ isOpen, onClose, defaultGoalId }: AddHabitDialogProps) {
  const { t } = useLanguage();
  const { addHabit } = useHabits();
  const { goals: activeGoals, isLoading: isLoadingGoals } = useGoals();
  const { settings: userSettings, isLoadingSettings: isLoadingUserSettings } = useUserSettings(); 
  const [isSubmitting, setIsSubmitting] = useState(false);
  const habitSchema = getHabitSchema(t);

  const enableGoalHabitLinking = !isLoadingUserSettings && (userSettings?.enableGoalFeatures && userSettings?.enableGoalHabitLinking);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<HabitFormData>({
    resolver: zodResolver(habitSchema),
    defaultValues: {
      name: "",
      goalId: defaultGoalId || "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        name: "",
        goalId: defaultGoalId && enableGoalHabitLinking ? defaultGoalId : "", 
      });
    }
  }, [isOpen, defaultGoalId, reset, enableGoalHabitLinking]);

  const handleFormSubmit = async (data: HabitFormData) => {
    setIsSubmitting(true);
    const newHabitData: NewHabitData = {
      name: data.name,
      goalId: enableGoalHabitLinking ? (data.goalId || undefined) : undefined, 
    };
    const success = await addHabit(newHabitData);
    if (success) {
      reset();
      onClose();
    }
    setIsSubmitting(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { reset(); onClose(); } }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline flex items-center gap-2">
            <PlusCircle /> {t('addHabitDialogTitle', "Add New Habit")}
          </DialogTitle>
          <DialogDescription>
            {t('addHabitDialogDesc', "Define a new daily habit you want to track. You can optionally link it to one of your goals.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
          <div>
            <Label htmlFor="habit-name">{t('habitFormNameLabel', "Habit Name")}</Label>
            <Input 
              id="habit-name" 
              {...register("name")} 
              placeholder={t('habitFormNamePlaceholder', "e.g., Exercise, Read for 30 minutes")} 
            />
            {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
          </div>

          {enableGoalHabitLinking && (
            <div>
              <Label htmlFor="habit-goalId">{t('habitFormGoalLabel', "Link to Goal (Optional)")}</Label>
              <Controller
                name="goalId"
                control={control}
                render={({ field }) => (
                  <Select 
                    onValueChange={(value) => field.onChange(value === "none" ? "" : value)} 
                    value={field.value || "none"}
                    disabled={isLoadingGoals || (!!defaultGoalId && enableGoalHabitLinking) }
                  >
                    <SelectTrigger id="habit-goalId" className="w-full">
                      <SelectValue placeholder={t('habitFormGoalPlaceholder', "Select a goal...")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('noGoalOption', "-- No Goal --")}</SelectItem>
                      {isLoadingGoals && <SelectItem value="loading" disabled>{t('loadingText', "Loading...")}</SelectItem>}
                      {!isLoadingGoals && activeGoals.map((goal: Goal) => (
                        <SelectItem key={goal.id} value={goal.id}>
                          {goal.description.length > 50 ? `${goal.description.substring(0, 47)}...` : goal.description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.goalId && <p className="text-sm text-destructive mt-1">{errors.goalId.message}</p>}
            </div>
          )}
          
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>{t('cancelBtn', "Cancel")}</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {t('addingButtonText', 'Adding...')}
                </>
              ) : (
                t('addHabitButton', "Add Habit")
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
