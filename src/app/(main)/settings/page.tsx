
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ThemeToggleButton } from "@/components/theme-toggle-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useLanguage } from "@/contexts/language-context";
import { Skeleton } from "@/components/ui/skeleton";
import { LanguageToggleButton } from "@/components/language/language-toggle-button";
import { Button } from "@/components/ui/button";

import { Save, Settings2, Loader2, Edit, KeyRound } from "lucide-react"; 

import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { useUserSettings } from "@/contexts/user-settings-context";
import type { UserSettingHabitWindowOption } from "@/types";
import { useAuth } from "@/contexts/auth-context";
import { Switch } from "@/components/ui/switch";
import { updateProfile } from "firebase/auth"; 
import { auth } from "@/lib/firebase"; 
import { ChangePasswordDialog } from "@/components/settings/change-password-dialog"; 

interface FeatureToggleProps {
  id: string;
  labelKey: string;
  defaultLabel: string;
  descriptionKey?: string;
  defaultDescription?: string;
  checked: boolean | undefined;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  isMainToggle?: boolean;
}

const FeatureToggleItem: React.FC<FeatureToggleProps> = ({ id, labelKey, defaultLabel, descriptionKey, defaultDescription, checked, onCheckedChange, disabled, isMainToggle }) => {
  const { t } = useLanguage();
  return (
    <div className={`flex items-start justify-between p-3 border rounded-md ${isMainToggle ? 'bg-muted/30 dark:bg-muted/20' : ''}`}>
      <div className="flex-1">
        <Label htmlFor={id} className={`cursor-pointer ${isMainToggle ? 'font-semibold text-base' : 'font-medium'}`}>
          {t(labelKey, defaultLabel)}
        </Label>
        {descriptionKey && (
          <p className="text-xs text-muted-foreground mt-0.5">
            {t(descriptionKey, defaultDescription || "")}
          </p>
        )}
      </div>
      <Switch
        id={id}
        checked={checked ?? true} // Default to true if undefined (during loading)
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="ms-4"
      />
    </div>
  );
};


export default function SettingsPage() {
  const { t, isLoadingTranslations } = useLanguage();
  const { toast } = useToast();
  const { settings: userSettings, isLoadingSettings, updateUserSettings } = useUserSettings();
  const { currentUser } = useAuth(); 

  const [selectedHabitWindowOption, setSelectedHabitWindowOption] = useState<UserSettingHabitWindowOption>("7");
  const [customHabitDays, setCustomHabitDays] = useState<number | string>(7);
  const [isSavingHabitSettings, setIsSavingHabitSettings] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isChangePasswordDialogOpen, setIsChangePasswordDialogOpen] = useState(false); 

  useEffect(() => {
    if (userSettings) {
      setSelectedHabitWindowOption(userSettings.habitTaskWindowOption || "7");
      setCustomHabitDays(userSettings.habitTaskCustomDays || 7);
    }
  }, [userSettings]);

  useEffect(() => {
    if (currentUser) {
        setDisplayName(currentUser.displayName || "");
    }
  }, [currentUser]);

  const handleSaveHabitSettings = useCallback(async () => {
    setIsSavingHabitSettings(true);
    let daysToSave = 7;
    if (selectedHabitWindowOption === "1") daysToSave = 1;
    else if (selectedHabitWindowOption === "7") daysToSave = 7;
    else if (selectedHabitWindowOption === "custom") {
      const parsedDays = parseInt(String(customHabitDays), 10);
      if (isNaN(parsedDays) || parsedDays < 1 || parsedDays > 60) {
        toast({ variant: "destructive", title: t('habitSettingsErrorTitle', "Invalid Input"), description: t('habitSettingsErrorDescInvalidDays', "Custom days must be between 1 and 60.") });
        setIsSavingHabitSettings(false);
        return;
      }
      daysToSave = parsedDays;
    }
    await updateUserSettings({ habitTaskWindowOption: selectedHabitWindowOption, habitTaskCustomDays: daysToSave });
    setIsSavingHabitSettings(false);
  }, [selectedHabitWindowOption, customHabitDays, updateUserSettings, t, toast]);

  const handleUpdateProfile = async () => {
    if (!currentUser || !auth.currentUser) { 
      toast({ variant: "destructive", title: t('authErrorTitle', "Authentication Error"), description: t('authErrorDescNotLoggedInProfile', "You must be logged in to update your profile.") });
      return;
    }
    if (!displayName.trim()) {
        toast({ variant: "destructive", title: t('updateProfileErrorTitle', "Update Failed"), description: t('updateProfileErrorDescDisplayNameRequired', "Display name cannot be empty.") });
        return;
    }
    setIsUpdatingProfile(true);
    try {
      await updateProfile(auth.currentUser, { displayName: displayName.trim() });
      toast({ title: t('updateProfileSuccessTitle', "Profile Updated"), description: t('updateProfileSuccessDesc', "Your display name has been updated.") });
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({ variant: "destructive", title: t('updateProfileErrorTitle', "Update Failed"), description: t('updateProfileErrorDesc', "Failed to update your profile.") });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const isGoogleSignInProvider = currentUser?.providerData.some(p => p.providerId === "google.com");

  if (isLoadingTranslations || isLoadingSettings) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-1/3" />
        {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <Settings2 className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold font-headline tracking-tight">{t('settingsTitle', 'Settings')}</h1>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('appearance', 'Appearance')}</CardTitle>
          <CardDescription>{t('appearanceDescription', 'Customize the look and feel of the application.')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <Label htmlFor="theme-toggle" className="text-base">{t('theme', 'Theme')}</Label>
            <ThemeToggleButton />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('languageSettings', 'Language')}</CardTitle>
          <CardDescription>{t('languageSettingsDescription', 'Choose your preferred language for the application.')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <Label htmlFor="language-toggle" className="text-base">{t('language', 'Language')}</Label>
            <LanguageToggleButton />
          </div>
        </CardContent>
      </Card>

      {/* Feature Preferences - Smart Assistant */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Assistant', 'Smart Assistant Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-assistant-main"
            labelKey="featureEnableInteractiveAssistantLabel" defaultLabel="Enable Smart Interactive Assistant"
            descriptionKey="featureEnableInteractiveAssistantDesc" defaultDescription="Access the AI chatbot to ask questions about your data and app features."
            checked={userSettings?.enableInteractiveAssistant}
            onCheckedChange={(checked) => updateUserSettings({ enableInteractiveAssistant: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>
      
      {/* Feature Preferences - Journal */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Journal', 'Journal Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-journaling-main"
            labelKey="featureEnableJournalingLabel" defaultLabel="Enable Daily Journaling"
            descriptionKey="featureEnableJournalingDesc" defaultDescription="Access the daily journal page, past entries, and related features."
            checked={userSettings?.enableJournaling}
            onCheckedChange={(checked) => updateUserSettings({ enableJournaling: checked })}
            isMainToggle
          />
          <FeatureToggleItem
            id="feature-journal-ai-prompts"
            labelKey="featureEnableJournalAIPromptsLabel" defaultLabel="Enable AI Journal Prompts"
            descriptionKey="featureEnableJournalAIPromptsDesc" defaultDescription="Get AI-generated prompts to inspire your journal entries."
            checked={userSettings?.enableJournalAIPrompts}
            onCheckedChange={(checked) => updateUserSettings({ enableJournalAIPrompts: checked })}
            disabled={!userSettings?.enableJournaling}
          />
        </CardContent>
      </Card>

      {/* Feature Preferences - Tasks */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Tasks', 'Task Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
           <FeatureToggleItem
            id="feature-tasks-main"
            labelKey="featureEnableTaskFeaturesLabel" defaultLabel="Enable Advanced Task Features"
            descriptionKey="featureEnableTaskFeaturesDesc" defaultDescription="Master toggle for all advanced task-related functionalities."
            checked={userSettings?.enableTaskFeatures}
            onCheckedChange={(checked) => updateUserSettings({ enableTaskFeatures: checked })}
            isMainToggle
          />
          <FeatureToggleItem
            id="feature-focus-mode"
            labelKey="featureEnableFocusModeLabel" defaultLabel="Enable Task Focus Mode"
            descriptionKey="featureEnableFocusModeDesc" defaultDescription="Use a Pomodoro timer to concentrate on individual tasks."
            checked={userSettings?.enableFocusMode}
            onCheckedChange={(checked) => updateUserSettings({ enableFocusMode: checked })}
            disabled={!userSettings?.enableTaskFeatures}
          />
          <FeatureToggleItem
            id="feature-ai-task-suggestions"
            labelKey="featureEnableAITaskSuggestionsLabel" defaultLabel="Enable AI Task Suggestions"
            descriptionKey="featureEnableAITaskSuggestionsDesc" defaultDescription="Get task ideas from AI based on your role and goals from the Tasks page."
            checked={userSettings?.enableAITaskSuggestions}
            onCheckedChange={(checked) => updateUserSettings({ enableAITaskSuggestions: checked })}
            disabled={!userSettings?.enableTaskFeatures}
          />
        </CardContent>
      </Card>
      
      {/* Feature Preferences - Goals */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Goals', 'Goal Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-goals-main"
            labelKey="featureEnableGoalFeaturesLabel" defaultLabel="Enable Advanced Goal Features"
            descriptionKey="featureEnableGoalFeaturesDesc" defaultDescription="Master toggle for all advanced goal-related functionalities."
            checked={userSettings?.enableGoalFeatures}
            onCheckedChange={(checked) => updateUserSettings({ enableGoalFeatures: checked })}
            isMainToggle
          />
          <FeatureToggleItem
            id="feature-ai-habits"
            labelKey="featureEnableAISuggestedHabitsLabel" defaultLabel="Enable AI Habit Suggestions (for Goals)"
            descriptionKey="featureEnableAISuggestedHabitsDesc" defaultDescription="Receive AI-driven habit ideas to support your long-term goals."
            checked={userSettings?.enableAISuggestedHabits}
            onCheckedChange={(checked) => updateUserSettings({ enableAISuggestedHabits: checked })}
            disabled={!userSettings?.enableGoalFeatures}
          />
          <FeatureToggleItem
            id="feature-goal-habit-linking"
            labelKey="featureEnableGoalHabitLinkingLabel" defaultLabel="Enable Linking Habits to Goals"
            descriptionKey="featureEnableGoalHabitLinkingDesc" defaultDescription="Associate your user-defined habits with specific goals for better tracking."
            checked={userSettings?.enableGoalHabitLinking}
            onCheckedChange={(checked) => updateUserSettings({ enableGoalHabitLinking: checked })}
            disabled={!userSettings?.enableGoalFeatures || !userSettings?.enableHabits}
          />
        </CardContent>
      </Card>

      {/* Feature Preferences - Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Notes', 'Notes Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-notes-main"
            labelKey="featureEnableNotesLabel" defaultLabel="Enable Notes Section"
            descriptionKey="featureEnableNotesDesc" defaultDescription="Access the dedicated section for creating and managing personal notes."
            checked={userSettings?.enableNotes}
            onCheckedChange={(checked) => updateUserSettings({ enableNotes: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>

      {/* Feature Preferences - Habit Tracking */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Habits', 'Habit Tracking Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-habits-main"
            labelKey="featureEnableHabitsLabel" defaultLabel="Enable Habit Tracker"
            descriptionKey="featureEnableHabitsDesc" defaultDescription="Define and track your daily habits to build routines."
            checked={userSettings?.enableHabits}
            onCheckedChange={(checked) => updateUserSettings({ enableHabits: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>

      {/* Feature Preferences - Reports */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Reports', 'Reporting Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-reports-main"
            labelKey="featureEnableReportsLabel" defaultLabel="Enable Reports Section"
            descriptionKey="featureEnableReportsDesc" defaultDescription="Access features for generating performance and goal reports."
            checked={userSettings?.enableReports}
            onCheckedChange={(checked) => updateUserSettings({ enableReports: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>

      {/* Feature Preferences - Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Insights', 'Productivity Insights Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-insights-main"
            labelKey="featureEnableInsightsLabel" defaultLabel="Enable Productivity Insights"
            descriptionKey="featureEnableInsightsDesc" defaultDescription="View charts and data visualizations related to your productivity."
            checked={userSettings?.enableInsights}
            onCheckedChange={(checked) => updateUserSettings({ enableInsights: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>
      
       {/* Feature Preferences - Achievements */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Achievements', 'Achievements Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-achievements-main"
            labelKey="featureEnableAchievementsLabel" defaultLabel="Enable Achievements System"
            descriptionKey="featureEnableAchievementsDesc" defaultDescription="Track and unlock milestones as you use the app. Disabling this may prevent achievement-related notifications."
            checked={userSettings?.enableAchievements}
            onCheckedChange={(checked) => updateUserSettings({ enableAchievements: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>

      {/* Feature Preferences - Inspiration Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_Inspiration', 'Inspiration Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-inspiration-main"
            labelKey="featureEnableInspirationModeLabel" defaultLabel="Enable Inspiration Mode"
            descriptionKey="featureEnableInspirationModeDesc" defaultDescription="Access a dedicated page with motivational content, daily tips, and productivity ideas."
            checked={userSettings?.enableInspirationMode}
            onCheckedChange={(checked) => updateUserSettings({ enableInspirationMode: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>

      {/* Feature Preferences - Quick Wins Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('settingsFeatureCat_QuickWins', 'Quick Win Mode Features')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FeatureToggleItem
            id="feature-quickwins-main"
            labelKey="featureEnableQuickWinsModeLabel" defaultLabel="Enable Quick Win Mode"
            descriptionKey="featureEnableQuickWinsModeDesc" defaultDescription="Access a list of small, easy-to-complete tasks to quickly build momentum."
            checked={userSettings?.enableQuickWinsMode}
            onCheckedChange={(checked) => updateUserSettings({ enableQuickWinsMode: checked })}
            isMainToggle
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('habitTaskGenerationTitle', 'Habit Task Generation')}</CardTitle>
          <CardDescription>{t('habitTaskGenerationDesc', 'Configure how far in the future daily habit-based tasks are automatically created for your goals.')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <RadioGroup value={selectedHabitWindowOption} onValueChange={(value) => setSelectedHabitWindowOption(value as UserSettingHabitWindowOption)} className="space-y-2">
            <div className="flex items-center space-x-2 p-3 border rounded-md"><RadioGroupItem value="1" id="habit-window-1" /><Label htmlFor="habit-window-1" className="cursor-pointer">{t('habitTaskWindow1Day', '1 Day')}</Label></div>
            <div className="flex items-center space-x-2 p-3 border rounded-md"><RadioGroupItem value="7" id="habit-window-7" /><Label htmlFor="habit-window-7" className="cursor-pointer">{t('habitTaskWindow7Days', '7 Days (Recommended)')}</Label></div>
            <div className="flex items-center space-x-2 p-3 border rounded-md">
              <RadioGroupItem value="custom" id="habit-window-custom" />
              <Label htmlFor="habit-window-custom" className="cursor-pointer">{t('habitTaskWindowCustom', 'Custom')}</Label>
              {selectedHabitWindowOption === "custom" && (<Input type="number" id="customHabitDays" value={customHabitDays} onChange={(e) => setCustomHabitDays(e.target.value === '' ? '' : Math.max(1, Math.min(60, parseInt(e.target.value, 10))))} className="w-24 h-8 ms-2" min="1" max="60" disabled={selectedHabitWindowOption !== 'custom'}/>)}
            </div>
          </RadioGroup>
          <Button onClick={handleSaveHabitSettings} disabled={isSavingHabitSettings}>
            {isSavingHabitSettings ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Save className="me-2 h-4 w-4" />}
            {isSavingHabitSettings ? t('savingButtonText', 'Saving...') : t('saveHabitSettingsButton', 'Save Habit Settings')}
          </Button>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{t('account', 'Account')}</CardTitle>
          <CardDescription>{t('accountDescription', 'Manage your account details.')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="space-y-2"><Label htmlFor="account-email">{t('emailLabel', "Email")}</Label><Input id="account-email" type="email" value={currentUser?.email || ''} disabled /></div>
            <div className="space-y-2"><Label htmlFor="account-display-name">{t('displayNameLabel', "Display Name")}</Label><Input id="account-display-name" type="text" placeholder={t('displayNamePlaceholder', 'Enter your display name')} value={displayName} onChange={(e) => setDisplayName(e.target.value)} disabled={isUpdatingProfile}/></div>
            <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={handleUpdateProfile} disabled={isUpdatingProfile || displayName === (currentUser?.displayName || "")} className="w-full sm:w-auto">{isUpdatingProfile ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Edit className="me-2 h-4 w-4" />}{isUpdatingProfile ? t('updatingButtonText', 'Updating...') : t('updateProfileButton', 'Update Profile')}</Button>
                <Button variant="outline" onClick={() => setIsChangePasswordDialogOpen(true)} disabled={isGoogleSignInProvider} className="w-full sm:w-auto"><KeyRound className="me-2 h-4 w-4" />{t('changePasswordButton', 'Change Password')}</Button>
            </div>
            {isGoogleSignInProvider && (<p className="text-xs text-muted-foreground pt-2">{t('accountSettingsChangePasswordGoogleUser', "Password changes are managed through your Google account.")}</p>)}
        </CardContent>
      </Card>
      
      <ChangePasswordDialog isOpen={isChangePasswordDialogOpen} onClose={() => setIsChangePasswordDialogOpen(false)}/>
    </div>
  );
}
