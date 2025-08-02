
"use client";

import React, { useState, useCallback } from "react";
import { GoalInputForm, type GoalFormData } from "@/components/goals/goal-input-form";
import { GoalList } from "@/components/goals/goal-list";
import { useLanguage } from "@/contexts/language-context";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGoals, type NewGoalData } from "@/contexts/goal-context";
import { Target, Archive, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { interpolate } from "@/lib/utils";
import { useUserSettings } from "@/contexts/user-settings-context";
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";
import { GoalTemplateSelector } from "@/components/goals/GoalTemplateSelector";

export default function GoalsPage() {
  const { t, isLoadingTranslations } = useLanguage();
  const { toast } = useToast();
  const { 
    goals, 
    archivedGoals,
    addGoal, 
    isLoading: activeGoalsLoading, 
    isLoadingArchived,
  } = useGoals(); 
  const { settings: userSettings, isLoadingSettings } = useUserSettings();

  const [viewMode, setViewMode] = useState<"active" | "archived">("active");

  const handleGoalSubmit = useCallback(async (data: GoalFormData) => {
    const newGoalData: NewGoalData = {
      description: data.description,
      targetDate: data.targetDate.toISOString(),
      hoursPerWeek: data.hoursPerWeek,
      notes: data.notes || undefined,
    };
    const newGoalId = await addGoal(newGoalData);
    if (newGoalId) {
      toast({
        title: t('goalSubmittedTitle', "Goal Set!"),
        description: interpolate(t('goalSubmittedDesc', `Your goal "{{description}}" has been recorded.`), { description: data.description.substring(0,30) }),
      });
    } else {
      toast({
        variant: "destructive",
        title: t('goalSubmissionErrorTitle', "Error Setting Goal"),
        description: t('goalSubmissionErrorDesc', "There was an issue saving your goal. Please try again."),
      });
    }
  }, [addGoal, t, toast]);
  
  const goalsToDisplay = viewMode === "active" ? goals : archivedGoals;
  const isLoadingCurrentView = viewMode === "active" ? activeGoalsLoading : isLoadingArchived;

  const renderSkeletons = () => (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <Target className="h-8 w-8 text-primary" />
        <Skeleton className="h-10 w-1/2" />
      </div>
      <Skeleton className="h-8 w-2/3" />
      
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader><Skeleton className="h-8 w-1/3 mb-2" /><Skeleton className="h-4 w-2/3" /></CardHeader>
        <CardContent><Skeleton className="h-24 w-full" /><div className="grid grid-cols-2 gap-4 mt-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div><Skeleton className="h-10 w-full mt-6" /></CardContent>
      </Card>
      
      <Separator/>

      <div className="flex justify-between items-center mt-4">
        <Skeleton className="h-8 w-1/4" />
        <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
      </div>
    </div>
  );

  if (isLoadingTranslations || isLoadingSettings || (activeGoalsLoading && viewMode === "active") || (isLoadingArchived && viewMode === "archived")) {
    return renderSkeletons();
  }

  if (!isLoadingSettings && userSettings?.enableGoalFeatures === false) {
    return <FeatureDisabledMessage featureNameKey="featureGoalsDisabledName" defaultFeatureName="Goal Management" />;
  }
  
  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
           <Target className="h-8 w-8 text-primary" />
           <h1 className="text-3xl font-bold font-headline tracking-tight">{t('lifeGoalAssistantTitle', 'My Life Goal Assistant')}</h1>
        </div>
        <p className="text-muted-foreground">
          {t('lifeGoalAssistantSubtitle', "Define your long-term ambitions and let us help you break them down into achievable steps.")}
        </p>
      </div>
      
      <Card className="w-full max-w-2xl mx-auto shadow-lg">
        <CardHeader>
          <CardTitle className="font-headline text-xl">{t('setNewGoalTitle', 'Set a New Long-Term Goal')}</CardTitle>
          <CardDescription>
            {t('setNewGoalDescription', "Tell us about your aspiration, when you want to achieve it, and how much time you can dedicate weekly.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GoalInputForm onSubmit={handleGoalSubmit} />
        </CardContent>
      </Card>

      <Separator />

      <GoalTemplateSelector />

      <Separator />

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold font-headline tracking-tight">
          {viewMode === 'active' ? t('myCurrentGoals', 'My Current Goals') : t('myArchivedGoals', 'My Archived Goals')}
        </h2>
        <div className="flex gap-2">
            <Button 
            variant={viewMode === 'active' ? 'default' : 'outline'} 
            onClick={() => setViewMode('active')}
            className="gap-2"
            aria-label={t('viewActiveGoalsAriaLabel', 'View active goals')}
            >
            <List className="h-4 w-4"/>
            {t('viewActiveGoalsButton', "Active Goals")}
            </Button>
            <Button 
            variant={viewMode === 'archived' ? 'default' : 'outline'} 
            onClick={() => setViewMode('archived')}
            className="gap-2"
            aria-label={t('viewArchivedGoalsAriaLabel', 'View archived goals')}
            >
            <Archive className="h-4 w-4"/>
            {t('viewArchivedGoalsButton', "Archived Goals")}
            </Button>
        </div>
      </div>

      {isLoadingCurrentView ? (
        <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <GoalList goals={goalsToDisplay} listType={viewMode} />
      )}
    </div>
  );
}
