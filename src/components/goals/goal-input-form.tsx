"use client";

import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Rocket } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";

const getGoalSchema = (t: Function) => z.object({
  description: z.string().min(10, { message: t('goalValidationDescriptionMin', "Goal description must be at least 10 characters.") }).max(500, { message: t('goalValidationDescriptionMax', "Goal description cannot exceed 500 characters.") }),
  targetDate: z.date({ required_error: t('goalValidationTargetDateRequired', "Target completion date is required.") }).min(new Date(), { message: t('goalValidationTargetDateFuture', "Target date must be in the future.") }),
  hoursPerWeek: z.coerce.number().min(1, { message: t('goalValidationHoursMin', "Please allocate at least 1 hour per week.") }).max(100, { message: t('goalValidationHoursMax', "Weekly hours seem high, ensure this is realistic (max 100).") }),
  notes: z.string().max(2000, { message: t('goalValidationNotesMax', "Notes cannot exceed 2000 characters.") }).optional(),
});

export type GoalFormData = z.infer<ReturnType<typeof getGoalSchema>>;

interface GoalInputFormProps {
  onSubmit: (data: GoalFormData) => Promise<void> | void;
  initialData?: Partial<GoalFormData>;
}

export function GoalInputForm({ onSubmit, initialData }: GoalInputFormProps) {
  const { t } = useLanguage();
  const goalSchema = getGoalSchema(t);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { control, register, handleSubmit, reset, formState: { errors } } = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: initialData || {
      description: "",
      hoursPerWeek: 5, 
      targetDate: undefined,
      notes: "",
    },
  });

  const handleFormSubmit = async (data: GoalFormData) => {
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      reset(); 
    } catch (error) {
      console.error("Error submitting goal:", error);
      // Toast for error is handled by the parent component
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div>
        <Label htmlFor="description">{t('goalDescriptionLabel', "Describe Your Goal")}</Label>
        <Textarea
          id="description"
          {...register("description")}
          placeholder={t('goalDescriptionPlaceholder', "e.g., Master Front-End Development by the end of 2025, Learn Spanish fluently, Run a marathon")}
          className="min-h-[100px]"
          aria-label={t('goalDescriptionAriaLabel', 'Goal description')}
        />
        {errors.description && <p className="text-sm text-destructive mt-1">{errors.description.message}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Label htmlFor="targetDate">{t('targetDateLabel', "Target Completion Date")}</Label>
          <Controller
            name="targetDate"
            control={control}
            render={({ field }) => (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !field.value && "text-muted-foreground"
                    )}
                    aria-label={t('targetDateAriaLabel', 'Select target completion date')}
                  >
                    {field.value ? format(field.value, "PPP") : <span>{t('pickDate', 'Pick a date')}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() -1))} 
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            )}
          />
          {errors.targetDate && <p className="text-sm text-destructive mt-1">{errors.targetDate.message}</p>}
        </div>
        <div>
          <Label htmlFor="hoursPerWeek">{t('hoursPerWeekLabel', "Available Hours Per Week")}</Label>
          <Input
            id="hoursPerWeek"
            type="number"
            {...register("hoursPerWeek")}
            placeholder={t('hoursPerWeekPlaceholder', "e.g., 10")}
            aria-label={t('hoursPerWeekAriaLabel', 'Available hours per week')}
          />
          {errors.hoursPerWeek && <p className="text-sm text-destructive mt-1">{errors.hoursPerWeek.message}</p>}
        </div>
      </div>

      <div>
        <Label htmlFor="notes">{t('goalFormNotesLabel', "Notes (Optional)")}</Label>
        <Textarea
          id="notes"
          {...register("notes")}
          placeholder={t('goalFormNotesPlaceholder', "Add any relevant notes for this goal...")}
          className="min-h-[80px]"
          aria-label={t('goalFormNotesAriaLabel', 'Optional notes for the goal')}
        />
        {errors.notes && <p className="text-sm text-destructive mt-1">{errors.notes.message}</p>}
      </div>
      
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="me-2 h-4 w-4 animate-spin" />
            {t('settingGoalButtonLoading', 'Setting Goal...')}
          </>
        ) : (
          <>
            <Rocket className="me-2 h-4 w-4" />
            {t('setGoalButton', 'Set My Goal')}
          </>
        )}
      </Button>
    </form>
  );
}
