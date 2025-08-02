
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useJournal } from '@/contexts/journal-context';
import type { JournalEntry, NewJournalEntryData } from '@/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BookOpenText, Lightbulb, Edit3, Trash2, Loader2, Save, PlusCircle, ChevronLeft, ChevronRight, WifiOff, MessageSquareQuote, EyeOff, Maximize, Minimize, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/contexts/language-context';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, addDays, subDays, isValid } from 'date-fns';
import { arSA, enUS } from 'date-fns/locale'; 
import { generateDailyJournalPrompts, type DailyJournalPromptsInput, type DailyJournalPromptsOutput } from '@/ai/flows/daily-journal-prompts';
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from '@/lib/utils';
import { useUserSettings } from '@/contexts/user-settings-context'; 
import Link from 'next/link';
import * as z from "zod"; 
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLayout } from '@/contexts/layout-context'; 

const getJournalSchema = (t: Function) => z.object({
  content: z.string().min(10, { message: t('journalValidationContentMin', "Journal entry must be at least 10 characters.") }).max(15000, { message: t('journalValidationContentMax', "Journal entry cannot exceed 15,000 characters.") }),
});

type JournalFormData = z.infer<ReturnType<typeof getJournalSchema>>;

const STATIC_PROMPT_KEYS = [
  "journalStaticPrompt1",
  "journalStaticPrompt2",
  "journalStaticPrompt3",
];

export default function JournalPage() {
  const { 
    journalEntries, 
    isLoadingEntries, 
    addJournalEntry, 
    updateJournalEntry, 
    deleteJournalEntry, 
    getJournalEntryByDate,
    isJournalingEnabled: contextIsJournalingEnabled 
  } = useJournal();
  const { t, locale, isLoadingTranslations } = useLanguage();
  const { toast } = useToast();
  const { settings: userSettings, isLoadingSettings: isLoadingUserSettings } = useUserSettings(); 
  const { setIsDistractionFree } = useLayout(); 

  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentEntry, setCurrentEntry] = useState<JournalEntry | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [aiPrompts, setAiPrompts] = useState<string[]>([]);
  const [selectedPrompt, setSelectedPrompt] = useState<string | undefined>(undefined);
  const [isLoadingAiPrompts, setIsLoadingAiPrompts] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDistractionFreeActive, setIsDistractionFreeActive] = useState(false); 
  
  const journalSchema = getJournalSchema(t);
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<JournalFormData>({
    resolver: zodResolver(journalSchema),
  });

  const formattedCurrentDate = useMemo(() => format(currentDate, "yyyy-MM-dd"), [currentDate]);

  const staticDailyPrompts = useMemo(() => {
    return STATIC_PROMPT_KEYS.map(key => t(key));
  }, [t]);

  const journalingEnabled = !isLoadingUserSettings && (userSettings?.enableJournaling ?? true) && contextIsJournalingEnabled;
  const aiPromptsEnabled = journalingEnabled && (userSettings?.enableJournalAIPrompts ?? true);

  useEffect(() => {
    setIsDistractionFree(isDistractionFreeActive);
    return () => {
      setIsDistractionFree(false); 
    };
  }, [isDistractionFreeActive, setIsDistractionFree]);

  const fetchCurrentEntry = useCallback(async () => {
    if (!journalingEnabled) {
      setCurrentEntry(null);
      setValue("content", "");
      setIsEditing(false); 
      return;
    }
    const entry = await getJournalEntryByDate(formattedCurrentDate);
    setCurrentEntry(entry);
    if (entry) {
      setValue("content", entry.content);
      setSelectedPrompt(entry.aiQuestion); 
      setIsEditing(false);
    } else {
      setValue("content", ""); 
      setIsEditing(true); 
    }
  }, [formattedCurrentDate, getJournalEntryByDate, setValue, journalingEnabled]);

  const fetchAiPrompts = useCallback(async () => {
    if (!aiPromptsEnabled) { 
      setAiPrompts([]);
      setIsLoadingAiPrompts(false);
      setAiError(null);
      return;
    }

    setIsLoadingAiPrompts(true);
    setAiError(null);
    const sessionKey = `journalPrompts-${formattedCurrentDate}-${locale}`;
    const cachedPrompts = sessionStorage.getItem(sessionKey);

    if (cachedPrompts) {
      setAiPrompts(JSON.parse(cachedPrompts));
      setSelectedPrompt(JSON.parse(cachedPrompts)[0] || undefined);
      setIsLoadingAiPrompts(false);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAiError(t('errorOfflineFeature', "This feature requires an internet connection."));
      setIsLoadingAiPrompts(false);
      return;
    }

    try {
      const input: DailyJournalPromptsInput = { currentDate: new Date().toISOString(), language: locale };
      const result = await generateDailyJournalPrompts(input);
      setAiPrompts(result.prompts);
      setSelectedPrompt(result.prompts[0] || undefined);
      sessionStorage.setItem(sessionKey, JSON.stringify(result.prompts));
    } catch (e: any) {
      console.error("Error generating journal prompts:", e);
      let errorMsgKey = 'aiErrorGenericDesc';
      if (e.message?.toLowerCase().includes('429') || e.message?.toLowerCase().includes('quota')) errorMsgKey = 'aiErrorRateLimitDesc';
      else if (e.message?.toLowerCase().includes('503') || e.message?.toLowerCase().includes('overloaded')) errorMsgKey = 'aiErrorServiceOverloadedDesc';
       else if (typeof navigator !== 'undefined' && !navigator.onLine) { // Check again
          errorMsgKey = 'errorOfflineFeature';
      }
      setAiError(t(errorMsgKey, "Failed to get journal prompts."));
      const fallbackPromptText = locale === 'ar'
        ? "ما هو الشيء الذي جعلك فخوراً بنفسك اليوم؟"
        : "What made you proud of yourself today?";
      setAiPrompts([fallbackPromptText]); 
      setSelectedPrompt(fallbackPromptText);
    } finally {
      setIsLoadingAiPrompts(false);
    }
  }, [locale, t, formattedCurrentDate, aiPromptsEnabled]);

  useEffect(() => {
    if (isLoadingUserSettings || !journalingEnabled) return;
    fetchCurrentEntry();
    if (!currentEntry && aiPromptsEnabled) { 
        fetchAiPrompts();
    } else if (currentEntry && !currentEntry.aiQuestion && aiPrompts.length === 0 && aiPromptsEnabled) { 
        fetchAiPrompts();
    } else if (currentEntry && currentEntry.aiQuestion) {
        setSelectedPrompt(currentEntry.aiQuestion); 
    }
  }, [formattedCurrentDate, fetchCurrentEntry, fetchAiPrompts, currentEntry, aiPrompts.length, isLoadingUserSettings, journalingEnabled, aiPromptsEnabled]);
  
  useEffect(() => { 
    if (isLoadingUserSettings || !journalingEnabled) return;
    if (currentEntry) {
      reset({ content: currentEntry.content });
      setSelectedPrompt(currentEntry.aiQuestion);
      setIsEditing(false);
    } else {
      reset({ content: "" });
      setIsEditing(true);
    }
  }, [currentEntry, reset, isLoadingUserSettings, journalingEnabled]);


  const handleDateChange = (date: Date | undefined) => {
    if (date && isValid(date)) {
      setCurrentDate(date);
    }
  };

  const goToPreviousDay = () => setCurrentDate(prev => subDays(prev, 1));
  const goToNextDay = () => setCurrentDate(prev => addDays(prev, 1));
  const isNextDayDisabled = format(currentDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");

  const handleFormSubmit = async (data: JournalFormData) => {
    if (!journalingEnabled) return;
    setIsSubmitting(true);
     if (typeof navigator !== 'undefined' && !navigator.onLine) {
      toast({ variant: "destructive", title: t('errorOfflineTitle'), description: t('errorOfflineActionFailed') });
      setIsSubmitting(false);
      return;
    }
    const entryData: NewJournalEntryData = {
      date: formattedCurrentDate,
      content: data.content,
      aiQuestion: selectedPrompt, 
    };
    if (currentEntry) {
      await updateJournalEntry(currentEntry.id, entryData);
    } else {
      const newEntryId = await addJournalEntry(entryData);
    }
    await fetchCurrentEntry(); 
    setIsSubmitting(false);
    setIsEditing(false);
  };

  const handleDeleteEntry = async () => {
    if (!journalingEnabled || !currentEntry) return;
    
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      toast({ variant: "destructive", title: t('errorOfflineTitle'), description: t('errorOfflineActionFailed') });
      return;
    }
    await deleteJournalEntry(currentEntry.id);
    setCurrentEntry(null);
    setValue("content", "");
    setSelectedPrompt(aiPrompts[0] || undefined);
    setIsEditing(true);
  };
  
  const cyclePrompt = () => {
    if (aiPrompts.length > 0) {
      const currentIndex = aiPrompts.indexOf(selectedPrompt || "");
      const nextIndex = (currentIndex + 1) % aiPrompts.length;
      setSelectedPrompt(aiPrompts[nextIndex]);
    }
  };

  const toggleDistractionFreeMode = () => {
    setIsDistractionFreeActive(prev => !prev);
  };

  if (isLoadingTranslations || isLoadingUserSettings) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/2" /> 
        <Skeleton className="h-8 w-1/3" /> 
        <Card className="lg:col-span-2">
          <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
          <CardContent><Skeleton className="h-48 w-full" /></CardContent>
          <CardFooter><Skeleton className="h-10 w-24" /></CardFooter>
        </Card>
      </div>
    );
  }

  if (!journalingEnabled) {
    return (
      <Card className="text-center py-10">
        <CardHeader>
          <EyeOff className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <CardTitle className="font-headline">{t('journalFeatureDisabledTitle', "Journaling Disabled")}</CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription>
            {t('journalFeatureDisabledDesc', "You have disabled the journaling feature. You can re-enable it in your settings.")}
          </CardDescription>
        </CardContent>
         <CardFooter className="justify-center">
            <Button asChild variant="outline">
                <Link href="/settings">{t('goToSettingsButton', "Go to Settings")}</Link>
            </Button>
        </CardFooter>
      </Card>
    );
  }

  const PastEntryItem = ({ entry }: { entry: JournalEntry }) => (
    <Button 
        variant="ghost" 
        className={cn(
            "w-full justify-start h-auto py-2 px-3 text-left",
            entry.date === formattedCurrentDate && "bg-accent text-accent-foreground"
        )}
        onClick={() => handleDateChange(parseISO(entry.date))}
    >
        <div className="flex flex-col">
            <span className="font-semibold">{format(parseISO(entry.date), "PPP", { locale: locale === 'ar' ? arSA : enUS})}</span>
            <span className="text-xs text-muted-foreground truncate">{entry.content.substring(0,50)}{entry.content.length > 50 ? '...' : ''}</span>
        </div>
    </Button>
  );


  return (
    <div className={cn(
      "grid grid-cols-1 gap-6",
      !isDistractionFreeActive && "lg:grid-cols-3" 
    )}>
      {!isDistractionFreeActive && (
        <Card className="lg:col-span-1 h-fit sticky top-20">
          <CardHeader>
            <CardTitle className="font-headline text-lg">{t('journalPastEntriesTitle', "Past Entries")}</CardTitle>
          </CardHeader>
          <CardContent className="max-h-[60vh] overflow-y-auto space-y-1 p-2">
            {isLoadingEntries && journalEntries.length === 0 ? (
              <>
                <Skeleton className="h-12 w-full mb-1" />
                <Skeleton className="h-12 w-full mb-1" />
                <Skeleton className="h-12 w-full" />
              </>
            ) : journalEntries.length > 0 ? (
              journalEntries.map(entry => <PastEntryItem key={entry.id} entry={entry} />)
            ) : (
              <p className="text-sm text-muted-foreground p-4 text-center">{t('journalNoPastEntries', "No past journal entries found.")}</p>
            )}
          </CardContent>
        </Card>
      )}

      <div className={cn(
        "space-y-6",
        isDistractionFreeActive ? "w-full h-full flex flex-col p-4 md:p-8" : "lg:col-span-2"
      )}>
        {!isDistractionFreeActive && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <BookOpenText className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold font-headline tracking-tight">{t('journalPageTitle', 'Daily Journal')}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={goToPreviousDay} aria-label={t('previousDayAriaLabel', "Previous day")}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                    {format(currentDate, "PPP", { locale: locale === 'ar' ? arSA : enUS})}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={currentDate}
                    onSelect={handleDateChange}
                    disabled={(date) => date > new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <Button variant="outline" size="icon" onClick={goToNextDay} disabled={isNextDayDisabled} aria-label={t('nextDayAriaLabel', "Next day")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        <Card className={cn(
          "shadow-xl",
          isDistractionFreeActive && "flex-grow flex flex-col h-full border-0 shadow-none rounded-none"
        )}>
          <CardHeader className={cn(isDistractionFreeActive && "pb-2 pt-0")}>
            <div className={cn("flex justify-between items-center", isDistractionFreeActive && "mb-2")}>
                <CardTitle className={cn("font-headline text-xl", isDistractionFreeActive && "text-base text-muted-foreground")}>
                    {t('journalEntryForDate', "Entry for:")} {format(currentDate, "PPP", { locale: locale === 'ar' ? arSA : enUS})}
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={toggleDistractionFreeMode} title={isDistractionFreeActive ? t('journalDistractionFreeToggleExit', "Exit Distraction-Free Mode") : t('journalDistractionFreeToggleEnter', "Enter Distraction-Free Mode")}>
                    {isDistractionFreeActive ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                </Button>
            </div>
            
            {!isDistractionFreeActive && (
              <div className="mt-3 space-y-4">
                <div className="p-3 bg-secondary/30 rounded-md">
                  <h4 className="text-sm font-semibold text-secondary-foreground mb-2 flex items-center gap-2">
                    <MessageSquareQuote className="h-5 w-5 text-primary"/>
                    {t('journalStaticPromptsTitle', "Daily Reflections")}
                  </h4>
                  <ul className="space-y-1 list-disc ps-5">
                    {staticDailyPrompts.map((prompt, index) => (
                      <li key={index} className="text-xs text-muted-foreground italic">{prompt}</li>
                    ))}
                  </ul>
                </div>

                {aiPromptsEnabled && (
                  <div className="space-y-1">
                    {isLoadingAiPrompts && <Skeleton className="h-5 w-3/4" />}
                    {aiError && (
                      <Alert variant="destructive" className="text-xs p-2">
                        <div className="flex items-center">
                            {aiError === t('errorOfflineFeature') ? <WifiOff className="h-4 w-4 me-2" /> : <AlertTriangle className="h-4 w-4 me-2" />}
                            <AlertDescription>{aiError}</AlertDescription>
                        </div>
                      </Alert>
                    )}
                    {!isLoadingAiPrompts && !aiError && aiPrompts.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-accent/30 rounded-md">
                        <Lightbulb className="h-5 w-5 text-yellow-500 flex-shrink-0" />
                        <p className="flex-grow italic">"{selectedPrompt || aiPrompts[0]}"</p>
                        {aiPrompts.length > 1 && isEditing && (
                          <Button variant="ghost" size="sm" onClick={cyclePrompt} className="text-xs">
                            {t('journalCyclePrompt', "New Prompt")}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardHeader>
          <form onSubmit={handleSubmit(handleFormSubmit)} className={cn(isDistractionFreeActive && "flex-grow flex flex-col")}>
            <CardContent className={cn(isDistractionFreeActive && "flex-grow p-2")}>
              {(isLoadingEntries || (isLoadingAiPrompts && !currentEntry && aiPromptsEnabled)) ? (
                <Skeleton className={cn("w-full", isDistractionFreeActive ? "h-full" : "h-48" )} />
              ) : isEditing || !currentEntry ? (
                <>
                  <Textarea
                    {...register("content")}
                    placeholder={t('journalContentPlaceholder', "What's on your mind today?")}
                    className={cn(
                        "text-base", 
                        isDistractionFreeActive ? "min-h-0 h-full w-full border-0 focus-visible:ring-0 focus-visible:ring-offset-0 p-2 text-lg resize-none" : "min-h-[250px]"
                    )}
                    disabled={isSubmitting}
                    aria-label={t('journalContentAriaLabel', 'Journal entry content')}
                  />
                  {errors.content && <p className="text-sm text-destructive mt-1">{errors.content.message}</p>}
                </>
              ) : (
                <div className={cn(
                  "prose dark:prose-invert max-w-none whitespace-pre-wrap text-base p-3 border rounded-md bg-background",
                  isDistractionFreeActive ? "h-full overflow-y-auto border-0 text-lg p-2" : "min-h-[250px]"
                )}>
                  {currentEntry.content}
                </div>
              )}
            </CardContent>
            <CardFooter className={cn("flex justify-end gap-2", isDistractionFreeActive && "py-2 px-2 border-t")}>
              {currentEntry && !isEditing && (
                <>
                  <Button type="button" variant="outline" onClick={() => setIsEditing(true)}>
                    <Edit3 className="me-2 h-4 w-4" />{t('editBtn', "Edit")}
                  </Button>
                  <Button type="button" variant="destructive" onClick={handleDeleteEntry}>
                    <Trash2 className="me-2 h-4 w-4" />{t('deleteBtn', "Delete")}
                  </Button>
                </>
              )}
              {isEditing && (
                <>
                  {currentEntry && <Button type="button" variant="ghost" onClick={() => {setIsEditing(false); reset({content: currentEntry.content});}} disabled={isSubmitting}>{t('cancelBtn', "Cancel")}</Button>}
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : (currentEntry ? <Save className="me-2 h-4 w-4" /> : <PlusCircle className="me-2 h-4 w-4" />)}
                    {isSubmitting ? t('savingButtonText', "Saving...") : (currentEntry ? t('saveChangesBtn', "Save Changes") : t('saveJournalEntryButton', "Save Entry"))}
                  </Button>
                </>
              )}
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}

    