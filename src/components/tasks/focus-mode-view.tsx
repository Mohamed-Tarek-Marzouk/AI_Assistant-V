
"use client";

import React, { useState, useEffect, useCallback } from "react";
import type { Task, GenerateFocusSessionSummaryInput } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Timer, XCircle, Lightbulb, CheckCircle, AlertTriangle, Loader2, Sparkles, WifiOff } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";
import { generateFocusSessionSummary } from "@/ai/flows/generate-focus-session-summary";
import { useToast } from "@/hooks/use-toast";

interface FocusModeViewProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task;
}

const FOCUS_DURATION_MINUTES = 25; // Default Pomodoro duration

export function FocusModeView({ isOpen, onClose, task }: FocusModeViewProps) {
  const { t, locale } = useLanguage();
  const { toast } = useToast();

  const [timeLeft, setTimeLeft] = useState(FOCUS_DURATION_MINUTES * 60);
  const [isTimerActive, setIsTimerActive] = useState(false);
  
  type FocusPhase = 'focusing' | 'capturingNotes' | 'displayingSummary' | 'error';
  const [focusSessionPhase, setFocusSessionPhase] = useState<FocusPhase>('focusing');
  const [sessionUserNotes, setSessionUserNotes] = useState("");
  const [aiGeneratedSummary, setAiGeneratedSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const resetComponentState = useCallback(() => {
    setTimeLeft(FOCUS_DURATION_MINUTES * 60);
    setIsTimerActive(false);
    setFocusSessionPhase('focusing');
    setSessionUserNotes("");
    setAiGeneratedSummary(null);
    setIsGeneratingSummary(false);
    setSummaryError(null);
  }, []);

  useEffect(() => {
    if (isOpen) {
      resetComponentState();
      setIsTimerActive(true); 
    } else {
      setIsTimerActive(false); 
    }
  }, [isOpen, resetComponentState]);

  useEffect(() => {
    if (!isTimerActive || timeLeft <= 0 || !isOpen) {
      if (timeLeft <= 0 && isOpen && focusSessionPhase === 'focusing') {
        setIsTimerActive(false);
        setFocusSessionPhase('capturingNotes');
      }
      return;
    }

    const intervalId = setInterval(() => {
      setTimeLeft((prevTime) => prevTime - 1);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isTimerActive, timeLeft, isOpen, focusSessionPhase]);

  const handleStopFocusButton = () => {
    setIsTimerActive(false);
    setFocusSessionPhase('capturingNotes');
  };

  const handleSkipAndFinish = () => {
    onClose(); 
  };
  
  const handleGenerateSummary = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSummaryError(t('errorOfflineFeature', "This feature requires an internet connection."));
        setFocusSessionPhase('error');
        toast({
            variant: "destructive",
            title: t('errorOfflineTitle', "Offline"),
            description: t('errorOfflineFeature', "This feature requires an internet connection."),
        });
        return;
    }
    setIsGeneratingSummary(true);
    setSummaryError(null);
    try {
      const input: GenerateFocusSessionSummaryInput = {
        taskTitle: task.title,
        taskDescription: task.description,
        sessionNotes: sessionUserNotes,
        language: locale,
      };
      const result = await generateFocusSessionSummary(input);
      setAiGeneratedSummary(result.summary);
      setFocusSessionPhase('displayingSummary');
    } catch (e: any) {
      console.error("Error generating focus session summary:", e);
      let errorMsgKey = 'aiErrorGenericDesc';
      if (e.message?.toLowerCase().includes('429') || e.message?.toLowerCase().includes('quota')) errorMsgKey = 'aiErrorRateLimitDesc';
      else if (e.message?.toLowerCase().includes('503') || e.message?.toLowerCase().includes('overloaded')) errorMsgKey = 'aiErrorServiceOverloadedDesc';
      else if (typeof navigator !== 'undefined' && !navigator.onLine) { // Check again
          errorMsgKey = 'errorOfflineFeature';
      }
      setSummaryError(t(errorMsgKey, "Failed to generate summary."));
      setFocusSessionPhase('error');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const renderContent = () => {
    switch (focusSessionPhase) {
      case 'focusing':
        return (
          <>
            <DialogHeader className="mb-6 text-center">
              <DialogTitle className="text-2xl sm:text-3xl font-bold font-headline text-primary">
                {t('focusModeTitle', "Focus Mode")}
              </DialogTitle>
              <DialogDescription className="text-base text-muted-foreground mt-1">
                {t('focusModeTaskLabel', "Focusing on:")} <span className="font-semibold text-foreground">{task.title}</span>
              </DialogDescription>
            </DialogHeader>
            <div className="my-8 flex flex-col items-center">
              <Timer className="h-16 w-16 sm:h-24 sm:w-24 mb-4 text-primary" />
              <p className="text-5xl sm:text-7xl font-mono font-bold tracking-tighter text-foreground">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </p>
              <p className="text-sm mt-2 text-muted-foreground">
                {t('focusModeTimeRemaining', "Time Remaining")}
              </p>
            </div>
            <Button onClick={handleStopFocusButton} variant="outline" size="lg" className="mt-8 group w-full sm:w-auto">
              <XCircle className="me-2 h-5 w-5 text-destructive group-hover:text-destructive-foreground transition-colors" />
              {t('focusModeStopButton', "Stop Focus Session")}
            </Button>
          </>
        );
      case 'capturingNotes':
        return (
          <>
            <DialogHeader className="mb-4 text-center">
              <DialogTitle className="text-xl sm:text-2xl font-bold font-headline text-primary flex items-center justify-center gap-2">
                 <CheckCircle className="h-7 w-7 text-green-500"/> {t('focusModeSessionEndedTitle', "Focus Session Ended!")}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-1">
                {t('focusModeSessionEndedDesc', "Task focused on:")} <span className="font-semibold text-foreground">{task.title}</span>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 w-full px-2 sm:px-0">
              <Label htmlFor="sessionUserNotes">{t('focusModeUserNotesLabel', "What did you accomplish or note during this session?")}</Label>
              <Textarea
                id="sessionUserNotes"
                value={sessionUserNotes}
                onChange={(e) => setSessionUserNotes(e.target.value)}
                placeholder={t('focusModeUserNotesPlaceholder', "e.g., Drafted the introduction, fixed bug X, outlined chapter 2...")}
                className="min-h-[100px]"
                disabled={isGeneratingSummary}
              />
            </div>
            <DialogFooter className="mt-6 flex flex-col sm:flex-row gap-2 w-full">
              <Button onClick={handleSkipAndFinish} variant="outline" className="w-full sm:w-auto" disabled={isGeneratingSummary}>
                {t('focusModeSkipSummaryButton', "Skip & Finish")}
              </Button>
              <Button onClick={handleGenerateSummary} className="w-full sm:w-auto" disabled={isGeneratingSummary}>
                {isGeneratingSummary ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {t('generatingButtonText', "Generating...")}
                  </>
                ) : (
                   <>
                    <Sparkles className="me-2 h-4 w-4"/>
                    {t('focusModeGenerateSummaryButton', "Get AI Summary & Finish")}
                   </>
                )}
              </Button>
            </DialogFooter>
          </>
        );
      case 'displayingSummary':
        return (
          <>
            <DialogHeader className="mb-4 text-center">
              <DialogTitle className="text-xl sm:text-2xl font-bold font-headline text-primary">
                {t('focusModeSummaryTitle', "Session Summary")}
              </DialogTitle>
               <DialogDescription className="text-sm text-muted-foreground mt-1">
                {t('focusModeTaskLabel', "Task:")} <span className="font-semibold text-foreground">{task.title}</span>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 w-full text-sm max-h-[50vh] overflow-y-auto p-1">
              {sessionUserNotes && (
                <div>
                  <h4 className="font-semibold text-muted-foreground mb-1">{t('focusModeYourNotesLabel', "Your Notes:")}</h4>
                  <p className="p-2 border rounded-md bg-muted/50 whitespace-pre-wrap">{sessionUserNotes}</p>
                </div>
              )}
              {aiGeneratedSummary && (
                <div>
                  <h4 className="font-semibold text-primary mb-1 flex items-center gap-1"><Lightbulb className="h-4 w-4"/>{t('focusModeAISummaryLabel', "AI Generated Summary:")}</h4>
                  <p className="p-2 border border-primary/30 rounded-md bg-primary/10 whitespace-pre-wrap">{aiGeneratedSummary}</p>
                </div>
              )}
            </div>
             <DialogFooter className="mt-6">
              <Button onClick={handleSkipAndFinish} className="w-full sm:w-auto">
                {t('doneButtonText', "Done")}
              </Button>
            </DialogFooter>
          </>
        );
      case 'error':
        return (
            <>
            <DialogHeader className="mb-4 text-center">
              <DialogTitle className="text-xl sm:text-2xl font-bold font-headline text-destructive flex items-center justify-center gap-2">
                 <AlertTriangle className="h-7 w-7"/> {t('errorTitle', "Error")}
              </DialogTitle>
            </DialogHeader>
            <Alert variant="destructive" className="my-4">
               {summaryError === t('errorOfflineFeature') ? <WifiOff className="h-4 w-4 me-1 inline-block"/> : <AlertTriangle className="h-4 w-4" />}
              <AlertTitle>{summaryError === t('errorOfflineFeature') ? t('errorOfflineTitle') : t('aiErrorGenericTitle', "Summary Generation Failed")}</AlertTitle>
              <AlertDescription>
                {summaryError || t('aiErrorGenericDesc', "An unexpected error occurred.")}
                </AlertDescription>
            </Alert>
            <DialogFooter className="mt-6 flex flex-col sm:flex-row gap-2 w-full">
                <Button onClick={() => setFocusSessionPhase('capturingNotes')} variant="outline" className="w-full sm:w-auto">
                    {t('tryAgainButtonText', "Try Again")}
                </Button>
                <Button onClick={handleSkipAndFinish} className="w-full sm:w-auto">
                    {t('focusModeSkipSummaryButton', "Skip & Finish")}
                </Button>
            </DialogFooter>
          </>
        );
    }
  };
  
  const dialogCloseHandler = (open: boolean) => {
    if (!open) { 
        onClose(); 
    }
  };


  return (
    <Dialog open={isOpen} onOpenChange={dialogCloseHandler}>
      <DialogContent 
        className="sm:max-w-lg p-0 overflow-hidden" 
        onPointerDownOutside={(e) => {
            if (focusSessionPhase !== 'focusing') e.preventDefault(); 
        }} 
        onEscapeKeyDown={(e) => {
             if (focusSessionPhase !== 'focusing') e.preventDefault(); 
        }}
      >
        <div className={cn(
          "flex flex-col items-center justify-center text-center p-6 sm:p-8 min-h-[60vh] sm:min-h-[350px] transition-colors duration-300",
          focusSessionPhase === 'focusing' && timeLeft <= 0 ? "bg-green-50 dark:bg-green-900/20" : "bg-background"
        )}>
          {renderContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
}

    