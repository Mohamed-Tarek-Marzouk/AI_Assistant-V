
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import type { Goal, GoalModule, SuggestedTask, Locale, Resource, NewResourceData, Habit } from "@/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { format, parseISO } from "date-fns";
import { Target, CalendarDays, Clock, Brain, Loader2, ListChecks, CheckCircle2, CircleDot, Circle, ClipboardList, Download, FileJson, Archive, ArchiveRestore, Lightbulb, Repeat, Repeat1, PlusCircle, StickyNote, WifiOff, TrendingUp, Link as LinkIcon, Mail, Share2, Users } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useGoals } from "@/contexts/goal-context";
import { useTasks } from "@/contexts/task-context";
import { useHabits } from "@/contexts/habit-context";
import { AddHabitDialog } from "@/components/habits/AddHabitDialog";
import { cn } from "@/lib/utils";
import { generateWeeklyGoalReport, type WeeklyGoalReportInput, type WeeklyGoalReportOutput } from "@/ai/flows/weekly-goal-report";
import { generateDailyHabits, type DailyHabitInput, type DailyHabitOutput } from "@/ai/flows/daily-habit-suggester";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ResourceList } from "@/components/resources/ResourceList";
import { ResourceForm } from "@/components/resources/ResourceForm";
import { useUserSettings } from "@/contexts/user-settings-context";
import { useAuth } from "@/contexts/auth-context";
import { interpolate } from "@/lib/utils";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Avatar, AvatarFallback } from "../ui/avatar";
import { ShareGoalDialog } from "./ShareGoalDialog";


interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

interface SuggestedHabitDisplay {
  text: string;
  recurrence?: "daily" | "weekly" | "once";
}

interface GoalCardProps {
  goal: Goal;
}


const MAX_VISIBLE_UNCOMPLETED_SUGGESTED_TASKS = 1;
const ARABIC_FONT_FILE_NAME = 'NotoSansArabic-Regular.ttf';
const ARABIC_FONT_ALIAS = 'CustomArabicFont';

const ModuleStatusIcon = ({ status }: { status: GoalModule['status'] }) => {
  if (status === 'completed') {
    return <CheckCircle2 className="me-2 h-4 w-4 text-green-500" />;
  }
  if (status === 'in-progress') {
    return <CircleDot className="me-2 h-4 w-4 text-yellow-500 animate-pulse" />;
  }
  return <Circle className="me-2 h-4 w-4 text-muted-foreground" />;
};

const RecurrenceIcon = ({ recurrence }: { recurrence?: SuggestedTask['recurrence'] | SuggestedHabitDisplay['recurrence'] }) => {
  if (recurrence === "daily") return <Repeat className="ms-2 h-3 w-3 text-blue-500" />;
  if (recurrence === "weekly") return <Repeat1 className="ms-2 h-3 w-3 text-purple-500" />;
  if (recurrence === "once") return <Target className="ms-2 h-3 w-3 text-green-500" />;
  return null;
};

const GoalCardComponent = ({ goal }: GoalCardProps) => {
  const { t, locale } = useLanguage();
  const { toast } = useToast();
  const {
    breakdownGoalAndStore, isLoadingBreakdown, toggleSuggestedTaskCompletion, toggleArchiveGoal,
    addResourceToGoal, updateResourceInGoal, deleteResourceFromGoal
  } = useGoals();
  const { addHabitAsTask } = useTasks();
  const { habits: allUserHabits, isLoadingHabits: isLoadingAllUserHabits } = useHabits();
  const { settings: userSettings, isLoadingSettings: isLoadingUserSettings } = useUserSettings();
  const { currentUser } = useAuth();

  const [isGeneratingWeeklyReport, setIsGeneratingWeeklyReport] = useState(false);
  const [isSendingWeeklyReportEmail, setIsSendingWeeklyReportEmail] = useState(false);
  const [weeklyReportData, setWeeklyReportData] = useState<WeeklyGoalReportOutput | null>(null);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingGoalPdf, setIsDownloadingGoalPdf] = useState(false);

  const [suggestedHabitsDisplay, setSuggestedHabitsDisplay] = useState<SuggestedHabitDisplay[]>([]);
  const [isLoadingAISuggestedHabits, setIsLoadingAISuggestedHabits] = useState(false);
  const [habitError, setHabitError] = useState<string | null>(null);
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = useState(false);

  const [isResourceFormOpen, setIsResourceFormOpen] = useState(false);
  const [resourceToEdit, setResourceToEdit] = useState<Resource | null>(null);
  const [isSubmittingResource, setIsSubmittingResource] = useState(false);

  const [isAddHabitDialogOpen, setIsAddHabitDialogOpen] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);

  const isBreakingDown = isLoadingBreakdown[goal.id] || false;
  const isOwnedByCurrentUser = currentUser?.uid === goal.userId;

  const showGoalFeatures = !isLoadingUserSettings && (userSettings?.enableGoalFeatures ?? true);
  const showAISuggestedHabits = showGoalFeatures && (userSettings?.enableAISuggestedHabits ?? true);
  const showGoalHabitLinking = showGoalFeatures && (userSettings?.enableGoalHabitLinking ?? true);


  const linkedHabits = useMemo(() => {
    return allUserHabits.filter(habit => habit.goalId === goal.id);
  }, [allUserHabits, goal.id]);

  const fetchAISuggestedHabits = useCallback(async () => {
    if (!showAISuggestedHabits || !goal.modules || goal.modules.length === 0) {
      setSuggestedHabitsDisplay([]);
      setIsLoadingAISuggestedHabits(false);
      setHabitError(null);
      return;
    }

    setIsLoadingAISuggestedHabits(true);
    setHabitError(null);

    const today = new Date().toDateString();
    const sessionKey = `aiDailyHabits-${goal.id}-${locale}-${today}`;
    const cachedHabits = sessionStorage.getItem(sessionKey);

    let habitsToProcess: SuggestedHabitDisplay[] = [];

    if (cachedHabits) {
      try {
        habitsToProcess = JSON.parse(cachedHabits);
      } catch (e) {
        console.error("Error parsing cached AI suggested habits, fetching new ones.", e);
        sessionStorage.removeItem(sessionKey);
      }
    }

    if (habitsToProcess.length > 0) {
      setSuggestedHabitsDisplay(habitsToProcess);
      setIsLoadingAISuggestedHabits(false);
      return;
    }
    
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setHabitError(t('errorOfflineFeature', "This feature requires an internet connection."));
      setIsLoadingAISuggestedHabits(false);
      return;
    }

    try {
      const habitInput: DailyHabitInput = {
        goalDescription: goal.description,
        goalModules: goal.modules.map(m => ({
          title: m.title,
          description: m.description,
          suggestedTasks: m.suggestedTasks.map(st => st.title)
        })),
        currentDate: new Date().toISOString(),
        language: locale,
      };
      const result: DailyHabitOutput = await generateDailyHabits(habitInput);
      if (result.suggestedHabits && result.suggestedHabits.length > 0) {
        habitsToProcess = result.suggestedHabits;
        sessionStorage.setItem(sessionKey, JSON.stringify(habitsToProcess));
      }
    } catch (e: any) {
      console.error("Error generating AI daily habits:", e);
      let errorMsgKey = 'aiErrorGenericDesc';
      if (e.message) {
        const lowerCaseMessage = e.message.toLowerCase();
        if (lowerCaseMessage.includes('429') || lowerCaseMessage.includes('quota')) errorMsgKey = 'aiErrorRateLimitDesc';
        else if (lowerCaseMessage.includes('503') || lowerCaseMessage.includes('overloaded')) errorMsgKey = 'aiErrorServiceOverloadedDesc';
      }
      setHabitError(t(errorMsgKey, "Failed to get AI daily habits. Please try again."));
    }

    setSuggestedHabitsDisplay(habitsToProcess);
    setIsLoadingAISuggestedHabits(false);
  }, [goal, t, locale, showAISuggestedHabits]);

 useEffect(() => {
    if (goal.modules && goal.modules.length > 0 && showAISuggestedHabits) {
        fetchAISuggestedHabits();
    } else {
        setSuggestedHabitsDisplay([]);
        setIsLoadingAISuggestedHabits(false);
        setHabitError(null);
    }
  }, [fetchAISuggestedHabits, goal.modules, locale, showAISuggestedHabits]);


  const handleBreakdown = useCallback(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      toast({
        variant: "destructive",
        title: t('errorOfflineTitle', "Offline"),
        description: t('errorOfflineFeature', "This feature requires an internet connection."),
      });
      return;
    }
    if ((!goal.modules || goal.modules.length === 0) && showGoalFeatures) {
      breakdownGoalAndStore(goal.id, locale);
    }
  }, [goal.id, goal.modules, breakdownGoalAndStore, locale, toast, t, showGoalFeatures]);

  const handleToggleSuggestedTask = useCallback((moduleId: string, suggestedTaskId: string) => {
    toggleSuggestedTaskCompletion(goal.id, moduleId, suggestedTaskId);
  }, [goal.id, toggleSuggestedTaskCompletion]);

  const handleToggleArchive = useCallback(async () => {
    await toggleArchiveGoal(goal.id, goal.isArchived);
    setIsArchiveConfirmOpen(false);
  }, [goal.id, goal.isArchived, toggleArchiveGoal]);

  const calculateGoalProgress = useCallback(() => {
    if (!goal.modules || goal.modules.length === 0) {
      return 0;
    }
    const completedModules = goal.modules.filter(module => module.status === "completed").length;
    return (completedModules / goal.modules.length) * 100;
  }, [goal.modules]);

  const goalProgress = calculateGoalProgress();

  const handleGenerateWeeklyReport = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      toast({
        variant: "destructive",
        title: t('errorOfflineTitle', "Offline"),
        description: t('errorOfflineFeature', "This feature requires an internet connection."),
      });
      return;
    }
    if (!showGoalFeatures) return;

    setIsGeneratingWeeklyReport(true);
    setWeeklyReportData(null);
    try {
      const reportInput: WeeklyGoalReportInput = {
        id: goal.id,
        userId: goal.userId,
        description: goal.description,
        targetDate: goal.targetDate,
        hoursPerWeek: goal.hoursPerWeek,
        modules: goal.modules?.map(m => ({
          id: m.id,
          title: m.title,
          description: m.description,
          status: m.status,
          suggestedTasks: m.suggestedTasks.map(st => ({
            id: st.id,
            title: st.title,
            completed: st.completed,
            recurrence: st.recurrence,
          }))
        })) || [],
        createdAt: goal.createdAt,
        isArchived: goal.isArchived,
        language: locale,
      };

      const report = await generateWeeklyGoalReport(reportInput);
      setWeeklyReportData(report);
      setIsReportDialogOpen(true);
      toast({
        title: t('weeklyReportGeneratedTitle', "Weekly Report Generated"),
        description: interpolate(t('weeklyReportGeneratedDesc', `Weekly report for '{{goalDescription}}' is ready.`), { goalDescription: goal.description.substring(0,30) }),
      });
    } catch (error: any) {
      console.error("Error generating weekly goal report:", error);
      let toastTitleKey = 'aiErrorGenericTitle';
      let toastDescKey = 'aiErrorGenericDesc';

      if (error.message) {
        const lowerCaseMessage = error.message.toLowerCase();
        if (lowerCaseMessage.includes('429') || lowerCaseMessage.includes('quota')) {
          toastTitleKey = 'aiErrorRateLimitTitle'; toastDescKey = 'aiErrorRateLimitDesc';
        } else if (lowerCaseMessage.includes('503') || lowerCaseMessage.includes('overloaded')) {
          toastTitleKey = 'aiErrorServiceOverloadedTitle'; toastDescKey = 'aiErrorServiceOverloadedDesc';
        }
      }
      toast({ variant: "destructive", title: t(toastTitleKey), description: t(toastDescKey) });
    } finally {
      setIsGeneratingWeeklyReport(false);
    }
  }, [goal, locale, t, toast, showGoalFeatures]);

  const handleDownloadJson = useCallback(() => {
    if (!weeklyReportData) return;
    const jsonString = JSON.stringify(weeklyReportData, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "TEKAM_Weekly_Goal_Report_" + goal.description.substring(0,20).replace(/\s/g, '_') + "_" + new Date().toISOString().split('T')[0] + ".json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [weeklyReportData, goal.description]);

  const handleDownloadPdf = useCallback(async () => {
    if (!weeklyReportData || !goal) return;
    setIsDownloadingPdf(true);

    const doc = new jsPDF() as jsPDFWithAutoTable;
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    let textXPosition = locale === 'ar' ? pageWidth - margin : margin;
    let textAlign: "left" | "center" | "right" = locale === 'ar' ? "right" : "left";
    let currentFont = 'Helvetica';

    if (locale === 'ar') {
      try {
        const fontResponse = await fetch("/fonts/" + ARABIC_FONT_FILE_NAME);
        if (!fontResponse.ok) throw new Error("Failed to fetch Arabic font: " + fontResponse.statusText);
        const fontArrayBuffer = await fontResponse.arrayBuffer();
        let binary = '';
        const bytes = new Uint8Array(fontArrayBuffer);
        for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
        const fontBase64 = btoa(binary);

        doc.addFileToVFS(ARABIC_FONT_FILE_NAME, fontBase64);
        doc.addFont(ARABIC_FONT_FILE_NAME, ARABIC_FONT_ALIAS, 'normal');
        doc.setFont(ARABIC_FONT_ALIAS, 'normal');
        currentFont = ARABIC_FONT_ALIAS;
      } catch (fontError) {
        console.error("Error loading/embedding Arabic font for Weekly Goal Report:", fontError);
        toast({ variant: "destructive", title: t('pdfFontErrorTitle', "PDF Font Error"), description: t('pdfFontErrorDesc', "Could not load the custom Arabic font. PDF may render Arabic incorrectly.") });
        doc.setFont('Noto Sans Arabic', 'normal');
        currentFont = 'Noto Sans Arabic';
        if (doc.getFontList()[currentFont] === undefined) {
             doc.setFont('Helvetica', 'normal');
             currentFont = 'Helvetica';
        }
      }
    } else {
      doc.setFont('Helvetica', 'normal');
    }

    const contentWidth = pageWidth - 2 * margin;
    const reportDate = weeklyReportData.reportDate ? format(parseISO(weeklyReportData.reportDate), "PPP") : format(new Date(), "PPP");

    doc.setFontSize(18);
    doc.text(t('weeklyGoalReportPdfTitle', "Weekly Goal Progress Report"), textXPosition, 22, { lang: locale, align: textAlign });
    doc.setFontSize(12);
    doc.text(t('goalTitleLabel', "Goal") + ": " + weeklyReportData.goalTitle, textXPosition, 30, { lang: locale, align: textAlign });
    doc.text(t('reportDateLabel', "Report Date") + ": " + reportDate, textXPosition, 36, { lang: locale, align: textAlign });

    let yPos = 46;

    const addSection = (titleKey: string, defaultTitle: string, content: string) => {
      if (!content) return;
      if (yPos > 250) { doc.addPage(); yPos = 20; doc.setFont(currentFont, 'normal'); }
      doc.setFontSize(14);
      doc.text(t(titleKey, defaultTitle), textXPosition, yPos, { lang: locale, align: textAlign });
      yPos += 7;
      doc.setFontSize(10);
      const splitContent = doc.splitTextToSize(content, contentWidth);
      doc.text(splitContent, textXPosition, yPos, { lang: locale, align: textAlign });
      yPos += (splitContent.length * 5) + 10;
    };

    addSection('progressSummaryPdfSection', "Progress Summary", weeklyReportData.progressSummary);
    addSection('motivationalFeedbackPdfSection', "Motivational Feedback", weeklyReportData.motivationalFeedback);
    addSection('nextStepsPdfSection', "Next Step Suggestions", weeklyReportData.nextStepSuggestions);

    if (goal.modules && goal.modules.length > 0) {
      if (yPos > 220) { doc.addPage(); yPos = 20; doc.setFont(currentFont, 'normal');}
      doc.setFontSize(14);
      doc.text(t('goalModulesStatusPdfSection', "Goal Modules & Task Status"), textXPosition, yPos, { lang: locale, align: textAlign });
      yPos += 7;

      goal.modules.forEach(module => {
        if (yPos > 260) { doc.addPage(); yPos = 20; doc.setFont(currentFont, 'normal');}
        doc.setFontSize(12);
        const moduleTextXForIndent = locale === 'ar' ? textXPosition - 2 : textXPosition + 2;
        doc.text(t('moduleLabel', "Module") + ": " + module.title + " (" + t(module.status, module.status) + ")", moduleTextXForIndent , yPos, { lang: locale, align: textAlign });
        yPos += 6;
        if (module.suggestedTasks.length > 0) {
          const taskTableBody = module.suggestedTasks.map(task => [task.title, task.completed ? t('completedStatus', "Completed") : t('pendingStatus', "Pending")]);
          doc.autoTable({
            startY: yPos,
            head: [[t('taskTitlePdfHeader', "Task Title"), t('statusPdfHeader', "Status")]],
            body: taskTableBody,
            theme: 'striped',
            styles: { fontSize: 8, cellPadding: 1.5, font: currentFont, fontStyle: 'normal' },
            headStyles: { fillColor: [64, 149, 237], fontSize: 9, font: currentFont, fontStyle: 'normal' },
            margin: { left: margin, right: margin },
            tableWidth: 'auto',
            didDrawPage: (data) => { doc.setFont(currentFont, 'normal'); },
            didParseCell: function (hookData) {
                if (hookData.section === 'head' || hookData.section === 'body') {
                    hookData.cell.styles.font = currentFont;
                    if (locale === 'ar') { hookData.cell.styles.halign = 'right'; }
                    else { hookData.cell.styles.halign = 'left'; }
                }
            }
          });
          yPos = (doc as any).lastAutoTable.finalY + 7;
        } else {
          doc.setFontSize(8);
          doc.text(t('noSubTasksForModulePdf', "No sub-tasks defined for this module."), moduleTextXForIndent, yPos, { lang: locale, align: textAlign });
          yPos += 5;
        }
      });
    }
    doc.save("TEKAM_Weekly_Report_" + goal.description.substring(0,20).replace(/\s/g, '_') + "_" + new Date().toISOString().split('T')[0] + ".pdf");
    setIsDownloadingPdf(false);
  }, [weeklyReportData, goal, locale, t, toast]);

  const handleEmailWeeklyReport = useCallback(async () => {
    // This functionality is disabled for static export.
    // It needs to be implemented via a serverless function.
    toast({
      title: t('featureUnavailableTitle', "Feature Unavailable"),
      description: t('featureUnavailableStaticExportDesc', "Emailing reports requires a server and has been disabled for this mobile-ready build."),
      variant: "default",
    });
  }, [t, toast]);

  const handleDownloadGoalPdf = useCallback(async () => {
    setIsDownloadingGoalPdf(true);
    const doc = new jsPDF() as jsPDFWithAutoTable;
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    let textXPosition = locale === 'ar' ? pageWidth - margin : margin;
    let textAlign: "left" | "center" | "right" = locale === 'ar' ? "right" : "left";
    let currentFont = 'Helvetica';

    if (locale === 'ar') {
        try {
          const fontResponse = await fetch("/fonts/" + ARABIC_FONT_FILE_NAME);
          if (!fontResponse.ok) throw new Error("Failed to fetch Arabic font: " + fontResponse.statusText);
          const fontArrayBuffer = await fontResponse.arrayBuffer();
          let binary = '';
          const bytes = new Uint8Array(fontArrayBuffer);
          for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
          const fontBase64 = btoa(binary);

          doc.addFileToVFS(ARABIC_FONT_FILE_NAME, fontBase64);
          doc.addFont(ARABIC_FONT_FILE_NAME, ARABIC_FONT_ALIAS, 'normal');
          doc.setFont(ARABIC_FONT_ALIAS, 'normal');
          currentFont = ARABIC_FONT_ALIAS;
        } catch (fontError) {
          console.error("Error loading/embedding Arabic font for Goal PDF:", fontError);
          toast({ variant: "destructive", title: t('pdfFontErrorTitle'), description: t('pdfFontErrorDesc') });
          doc.setFont('Noto Sans Arabic', 'normal');
          currentFont = 'Noto Sans Arabic';
          if (doc.getFontList()[currentFont] === undefined) {
               doc.setFont('Helvetica', 'normal');
               currentFont = 'Helvetica';
          }
        }
      } else {
        doc.setFont('Helvetica', 'normal');
      }
    const contentWidth = pageWidth - 2 * margin;

    doc.setFontSize(18);
    doc.text(t('goalDetailsPdfTitle', "Goal Details Report"), textXPosition, 22, { lang: locale, align: textAlign });
    let yPos = 30;

    const addDetail = (labelKey: string, defaultLabel: string, value?: string | number | null) => {
        if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) return;
        if (yPos > 260) { doc.addPage(); yPos = 20; doc.setFont(currentFont, 'normal'); }
        doc.setFontSize(12);
        doc.text(t(labelKey, defaultLabel) + ":", textXPosition, yPos, { lang: locale, align: textAlign });
        doc.setFontSize(10);
        if (typeof value === 'string' && value.includes('\n')) { // Handle multiline notes
            const splitValue = doc.splitTextToSize(value, contentWidth - (locale === 'ar' ? 0 : 25)); // Adjust width for label
            doc.text(splitValue, locale === 'ar' ? textXPosition - 25 : textXPosition + 25, yPos, { lang: locale, align: textAlign });
            yPos += (splitValue.length * 5) + 5;
        } else {
            doc.text(String(value), locale === 'ar' ? textXPosition - (doc.getTextWidth(t(labelKey, defaultLabel) + ":") + 2) : textXPosition + doc.getTextWidth(t(labelKey, defaultLabel) + ":") + 2, yPos, { lang: locale, align: 'left' });
            yPos += 7;
        }
    };

    addDetail('goalDescriptionPdfSection', "Goal Description", goal.description);
    addDetail('goalTargetDatePdfSection', "Target Date", format(parseISO(goal.targetDate), "PPP"));
    addDetail('goalHoursPerWeekPdfSection', "Hours per Week", goal.hoursPerWeek);
    addDetail('goalNotesPdfSection', "Notes", goal.notes);

    if (goal.resources && goal.resources.length > 0) {
        if (yPos > 240) { doc.addPage(); yPos = 20; doc.setFont(currentFont, 'normal');}
        doc.setFontSize(12);
        doc.text(t('goalResourcesPdfSection', "Resources"), textXPosition, yPos, { lang: locale, align: textAlign });
        yPos += 7;
        doc.autoTable({
            startY: yPos,
            head: [[t('resourceTitlePdfHeader', "Title"), t('resourceTypePdfHeader', "Type"), t('resourceUrlPdfHeader', "URL")]],
            body: goal.resources.map(r => [r.title, t('resourceType_'+r.type, r.type), r.url]),
            theme: 'striped', styles: { fontSize: 8, font: currentFont, fontStyle: 'normal' }, headStyles: { fillColor: [100, 149, 237], font: currentFont, fontStyle: 'normal' },
            margin: { left: margin, right: margin }, tableWidth: 'auto',
            didDrawPage: () => { doc.setFont(currentFont, 'normal'); },
            didParseCell: function (hookData) {
                if (hookData.section === 'head' || hookData.section === 'body') {
                    hookData.cell.styles.font = currentFont;
                    hookData.cell.styles.halign = locale === 'ar' ? 'right' : 'left';
                }
            }
        });
        yPos = (doc as any).lastAutoTable.finalY + 10;
    }

    if (goal.modules && goal.modules.length > 0) {
        if (yPos > 220) { doc.addPage(); yPos = 20; doc.setFont(currentFont, 'normal');}
        doc.setFontSize(12);
        doc.text(t('goalModulesPdfSection', "Modules"), textXPosition, yPos, { lang: locale, align: textAlign });
        yPos += 7;
        goal.modules.forEach(module => {
            if (yPos > 260) { doc.addPage(); yPos = 20; doc.setFont(currentFont, 'normal');}
            doc.setFontSize(10);
            const moduleTextXForIndent = locale === 'ar' ? textXPosition -2 : textXPosition + 2;
            doc.text(t('moduleTitlePdfHeader', "Module") + ": " + module.title + " (" + t(module.status, module.status) + ")", moduleTextXForIndent, yPos, { lang: locale, align: textAlign });
            yPos += 6;
            if (module.suggestedTasks.length > 0) {
                doc.autoTable({
                    startY: yPos,
                    head: [[t('taskTitlePdfHeader', "Task Title"), t('statusPdfHeader', "Status")]],
                    body: module.suggestedTasks.map(task => [task.title, task.completed ? t('completedStatus', "Completed") : t('pendingStatus', "Pending")]),
                    theme: 'grid', styles: { fontSize: 8, font: currentFont, fontStyle: 'normal' }, headStyles: { fillColor: [100, 149, 237], font: currentFont, fontStyle: 'normal' },
                    margin: { left: margin + (locale==='ar' ? 0 : 2), right: margin + (locale==='ar' ? 2 : 0) }, tableWidth: 'auto',
                    didDrawPage: () => { doc.setFont(currentFont, 'normal'); },
                    didParseCell: function (hookData) {
                        if (hookData.section === 'head' || hookData.section === 'body') {
                            hookData.cell.styles.font = currentFont;
                             hookData.cell.styles.halign = locale === 'ar' ? 'right' : 'left';
                        }
                    }
                });
                yPos = (doc as any).lastAutoTable.finalY + 7;
            }
        });
    }
    doc.save("TEKAM_Goal_Details_" + goal.description.substring(0,20).replace(/\s/g, '_') + "_" + new Date().toISOString().split('T')[0] + ".pdf");
    setIsDownloadingGoalPdf(false);
  }, [goal, locale, t, toast]);


  const handleOpenAddResourceForm = () => {
    setResourceToEdit(null);
    setIsResourceFormOpen(true);
  };

  const handleOpenEditResourceForm = (resource: Resource) => {
    setResourceToEdit(resource);
    setIsResourceFormOpen(true);
  };

  const handleCloseResourceForm = () => {
    setIsResourceFormOpen(false);
    setResourceToEdit(null);
  };

  const handleResourceFormSubmit = async (data: NewResourceData) => {
    setIsSubmittingResource(true);
    if (resourceToEdit) {
      await updateResourceInGoal(goal.id, resourceToEdit.id, data);
    } else {
      await addResourceToGoal(goal.id, data);
    }
    setIsSubmittingResource(false);
    handleCloseResourceForm();
  };

  const handleDeleteResource = async (resourceId: string) => {
    await deleteResourceFromGoal(goal.id, resourceId);
  };


  return (
    <>
      <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col h-full">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1 overflow-hidden">
                <CardTitle className="text-lg font-headline flex items-center">
                    <Target className="me-2 h-5 w-5 text-primary flex-shrink-0" />
                    <span className="truncate">{goal.description}</span>
                </CardTitle>
                {!isOwnedByCurrentUser && goal.ownerName && (
                <CardDescription className="text-xs pt-1 mt-1">
                    {t('goalCardSharedByLabel', 'Shared by:')} {goal.ownerName}
                </CardDescription>
                )}
                {goal.sharedWith && goal.sharedWith.length > 0 && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 mt-1">
                        <Users className="h-3 w-3 flex-shrink-0"/>
                        <div className="flex -space-x-2 overflow-hidden">
                            {goal.sharedWith.slice(0, 3).map((email, index) => (
                                <Avatar key={index} className="h-4 w-4 border-2 border-background">
                                    <AvatarFallback className="text-[8px]">{email.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                            ))}
                        </div>
                        {goal.sharedWith.length > 3 && (
                            <span className="text-xs">+{goal.sharedWith.length - 3}</span>
                        )}
                    </div>
                )}
            </div>
            <div className="flex items-center">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" aria-label={t('goalCardShareOptionsAriaLabel', 'Share or manage goal')}>
                            <Share2 className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                         {isOwnedByCurrentUser && (
                            <DropdownMenuItem onClick={() => setIsShareDialogOpen(true)}>
                                <Users className="me-2 h-4 w-4" />
                                {t('shareGoalButton', 'Share Goal')}
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={handleDownloadGoalPdf} disabled={isDownloadingGoalPdf}>
                            {isDownloadingGoalPdf ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Download className="me-2 h-4 w-4" />}
                            {t('downloadGoalPdfButton', 'Download Goal as PDF')}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <AlertDialog open={isArchiveConfirmOpen} onOpenChange={setIsArchiveConfirmOpen}>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-primary"
                        onClick={() => setIsArchiveConfirmOpen(true)}
                        aria-label={goal.isArchived ? t('goalCardUnarchiveAriaLabel', "Unarchive goal: " + goal.description) : t('goalCardArchiveAriaLabel', "Archive goal: " + goal.description)}
                    >
                    {goal.isArchived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                    </Button>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>
                        {goal.isArchived ? t('confirmUnarchiveTitle', "Confirm Unarchive") : t('confirmArchiveTitle', "Confirm Archive")}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        {goal.isArchived
                        ? t('confirmUnarchiveMessage', "Are you sure you want to unarchive this goal? It will reappear in your active goals list.")
                        : t('confirmArchiveMessage', "Are you sure you want to archive this goal? It will be hidden from your active goals list but can be restored later.")}
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>{t('cancelBtn', "Cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleToggleArchive} aria-label={goal.isArchived ? t('confirmUnarchiveBtnAriaLabel', "Confirm unarchiving the goal") : t('confirmArchiveBtnAriaLabel', "Confirm archiving the goal")}>
                        {goal.isArchived ? t('unarchiveBtn', "Unarchive") : t('archiveBtn', "Archive")}
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
                </AlertDialog>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 flex-grow">
          <div className="flex items-center text-sm text-muted-foreground">
            <CalendarDays className="me-2 h-4 w-4" />
            <span>{t('targetDateLabel', 'Target Date')}: {format(parseISO(goal.targetDate), "PPP")}</span>
          </div>
          <div className="flex items-center text-sm text-muted-foreground">
            <Clock className="me-2 h-4 w-4" />
            <span>{t('hoursPerWeekLabel', 'Hours/Week')}: {goal.hoursPerWeek}</span>
          </div>
          {goal.notes && (
            <div className="mt-2 pt-2 border-t border-border/50">
              <div className="flex items-start text-xs text-muted-foreground">
                <StickyNote className="me-2 h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                <p className="whitespace-pre-wrap break-words">
                  <span className="font-medium">{t('goalCardNotesLabel', "Notes")}: </span>
                  {goal.notes}
                </p>
              </div>
            </div>
          )}

          <ResourceList
            resources={goal.resources || []}
            onAddResource={handleOpenAddResourceForm}
            onEditResource={handleOpenEditResourceForm}
            onDeleteResource={handleDeleteResource}
            entityType="goal"
            isArchived={goal.isArchived}
          />

          {(!goal.modules || goal.modules.length === 0) && showGoalFeatures && (
            <Button onClick={handleBreakdown} disabled={isBreakingDown || !!goal.isArchived} className="w-full mt-4">
              {isBreakingDown ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {t('breakingDownGoalButtonLoading', 'Breaking Down Goal...')}
                </>
              ) : (
                <>
                  <Brain className="me-2 h-4 w-4" />
                  {t('breakdownGoalButton', 'Breakdown Goal with AI')}
                </>
              )}
            </Button>
          )}

          {goal.modules && goal.modules.length > 0 && (
            <div className="mt-4 space-y-4">
              <div>
                  <div className="flex justify-between items-center mb-1">
                      <h4 className="text-sm font-semibold text-primary">{t('goalProgressTitle', 'Overall Goal Progress')}</h4>
                      <span className="text-xs text-muted-foreground">{Math.round(goalProgress)}%</span>
                  </div>
                  <Progress value={goalProgress} className="w-full h-2" aria-label={interpolate(t('goalProgressAriaLabel', 'Goal progress: {{progress}}%'), {progress: String(Math.round(goalProgress))})} />
              </div>

              {showGoalFeatures && (
                <Button onClick={handleGenerateWeeklyReport} disabled={isGeneratingWeeklyReport || !!goal.isArchived} className="w-full" variant="outline">
                  {isGeneratingWeeklyReport ? (
                    <>
                      <Loader2 className="me-2 h-4 w-4 animate-spin" />
                      {t('generatingWeeklyReportBtnLoading', 'Generating Report...')}
                    </>
                  ) : (
                    <>
                      <ClipboardList className="me-2 h-4 w-4" />
                      {t('generateWeeklyReportBtn', 'Generate Weekly Report')}
                    </>
                  )}
                </Button>
              )}

              {showAISuggestedHabits && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-md font-semibold text-primary flex items-center">
                    <Lightbulb className="me-2 h-5 w-5" />
                    {t('dailyHabitSuggestionsTitle', "AI Daily Habit Suggestions")}
                  </h4>
                  {isLoadingAISuggestedHabits && <p className="text-xs text-muted-foreground">{t('loadingHabits', "Loading habits...")} <Loader2 className="ms-1 h-3 w-3 animate-spin inline-block"/></p>}
                  {habitError && (
                      <div className="flex items-center gap-1 text-xs text-destructive">
                          {habitError === t('errorOfflineFeature') ? <WifiOff className="h-3 w-3" /> : null}
                          <span>{habitError}</span>
                      </div>
                  )}
                  {!isLoadingAISuggestedHabits && !habitError && suggestedHabitsDisplay.length === 0 && (
                    <p className="text-xs text-muted-foreground italic">{t('noHabitsSuggested', "No specific daily habits suggested for today, or goal not broken down.")}</p>
                  )}
                  {!isLoadingAISuggestedHabits && !habitError && suggestedHabitsDisplay.length > 0 && (
                    <ul className="list-none ps-0 space-y-1">
                      {suggestedHabitsDisplay.map((habit, index) => (
                        <li key={index} className="text-xs text-muted-foreground flex items-center justify-between py-1">
                          <span className="flex items-center">
                            {habit.text}
                            <RecurrenceIcon recurrence={habit.recurrence} />
                            {habit.recurrence && <span className="ms-1 text-xs text-primary/80">({t(habit.recurrence, habit.recurrence)})</span>}
                          </span>
                          {!goal.isArchived && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="px-2 py-1 h-auto text-xs"
                              onClick={() => addHabitAsTask(habit, goal)}
                              aria-label={interpolate(t('addHabitToTasksAriaLabel', `Add habit "{{habitText}}" to tasks`), { habitText: habit.text })}
                            >
                              <PlusCircle className="me-1 h-3 w-3"/>
                              {t('addHabitToTasksButton', "Add")}
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {showGoalHabitLinking && (
                <div className="space-y-2 pt-3 border-t border-border/30">
                  <div className="flex justify-between items-center">
                      <h4 className="text-md font-semibold text-primary flex items-center">
                          <TrendingUp className="me-2 h-5 w-5" />
                          {t('linkedHabitsTitle', "Related Habits")}
                      </h4>
                      {!goal.isArchived && (
                          <Button
                              variant="outline"
                              size="sm"
                              className="px-2 py-1 h-auto text-xs"
                              onClick={() => setIsAddHabitDialogOpen(true)}
                              aria-label={t('addRelatedHabitAriaLabel', 'Add related habit to this goal')}
                          >
                              <PlusCircle className="me-1 h-3 w-3"/>
                              {t('addRelatedHabitButton', "Add Habit")}
                          </Button>
                      )}
                  </div>
                  {isLoadingAllUserHabits && <p className="text-xs text-muted-foreground">{t('loadingHabits', "Loading habits...")}</p>}
                  {!isLoadingAllUserHabits && linkedHabits.length === 0 && (
                      <p className="text-xs text-muted-foreground italic">{t('noLinkedHabits', "No habits linked to this goal yet.")}</p>
                  )}
                  {!isLoadingAllUserHabits && linkedHabits.length > 0 && (
                      <ul className="list-none ps-0 space-y-1">
                          {linkedHabits.map((habit) => (
                              <li key={habit.id} className="text-xs text-muted-foreground flex items-center py-1">
                                  <LinkIcon className="me-2 h-3 w-3 text-primary/70"/>
                                  {habit.name}
                              </li>
                          ))}
                      </ul>
                  )}
                </div>
              )}


              <h4 className="text-md font-semibold text-primary flex items-center mt-4">
                <ListChecks className="me-2 h-5 w-5" />
                {t('goalModulesTitle', 'Goal Modules')}
              </h4>
              <Accordion type="single" collapsible className="w-full" defaultValue={goal.modules[0]?.id ? "module-" + goal.modules[0].id: undefined}>
                {goal.modules.map((module) => {
                  const uncompletedModuleTasks = module.suggestedTasks.filter(task => !task.completed);
                  const completedModuleTasks = module.suggestedTasks.filter(task => task.completed);
                  const visibleUncompletedTasks = uncompletedModuleTasks.slice(0, MAX_VISIBLE_UNCOMPLETED_SUGGESTED_TASKS);

                  return (
                    <AccordionItem value={"module-" + module.id} key={module.id}>
                      <AccordionTrigger className="text-sm font-medium hover:no-underline">
                        <div className="flex items-center">
                          <ModuleStatusIcon status={module.status} />
                          {module.title}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="ps-2">
                        <p className="text-xs text-muted-foreground mb-2">{module.description}</p>

                        {visibleUncompletedTasks.length > 0 && (
                          <ul className="space-y-1 ps-2 mb-2">
                            {visibleUncompletedTasks.map((task) => (
                              <li key={task.id} className="flex items-center text-xs">
                                <Checkbox
                                  id={goal.id + "-" + module.id + "-" + task.id}
                                  checked={task.completed}
                                  onCheckedChange={() => handleToggleSuggestedTask(module.id, task.id)}
                                  className="me-2"
                                  aria-label={interpolate(t('goalCardMarkTaskCompleteAriaLabel', `Mark task "{{taskTitle}}" for module "{{moduleTitle}}" as {{status}}`), { taskTitle: task.title, moduleTitle: module.title, status: task.completed ? t('incompleteStatus', 'incomplete') : t('completeStatus', 'complete')})}
                                  disabled={!!goal.isArchived}
                                />
                                <label
                                  htmlFor={goal.id + "-" + module.id + "-" + task.id}
                                  className={cn("cursor-pointer flex items-center", (task.completed && !goal.isArchived) && "line-through", !!goal.isArchived && "cursor-not-allowed opacity-70")}
                                >
                                  {task.title}
                                  <RecurrenceIcon recurrence={task.recurrence} />
                                  {task.recurrence && <span className="ms-1 text-xs text-primary/80">({t(task.recurrence as string, task.recurrence as string)})</span>}
                                </label>
                              </li>
                            ))}
                          </ul>
                        )}
                        {uncompletedModuleTasks.length > MAX_VISIBLE_UNCOMPLETED_SUGGESTED_TASKS && (
                            <p className="text-xs text-muted-foreground italic ps-2 mb-2">
                                {interpolate(t('moreTasksWillAppear', `+ {{count}} more tasks will appear as you complete these.`), { count: String(uncompletedModuleTasks.length - MAX_VISIBLE_UNCOMPLETED_SUGGESTED_TASKS) })}
                            </p>
                        )}

                        {completedModuleTasks.length > 0 && (
                          <>
                            {visibleUncompletedTasks.length > 0 && <hr className="my-2"/>}
                            <p className="text-xs font-semibold text-muted-foreground ps-2 mb-1">{t('completedModuleTasks', "Completed tasks for this module:")}</p>
                            <ul className="space-y-1 ps-2 opacity-70">
                              {completedModuleTasks.map((task) => (
                                <li key={task.id} className="flex items-center text-xs">
                                  <Checkbox
                                    id={goal.id + "-" + module.id + "-" + task.id + "-completedView"}
                                    checked={task.completed}
                                    onCheckedChange={() => handleToggleSuggestedTask(module.id, task.id)}
                                    className="me-2"
                                    aria-label={interpolate(t('goalCardMarkTaskCompleteAriaLabel', `Mark task "{{taskTitle}}" for module "{{moduleTitle}}" as {{status}}`), { taskTitle: task.title, moduleTitle: module.title, status: task.completed ? t('incompleteStatus', 'incomplete') : t('completeStatus', 'complete')})}
                                    disabled={!!goal.isArchived}
                                  />
                                  <label
                                    htmlFor={goal.id + "-" + module.id + "-" + task.id + "-completedView"}
                                    className={cn("cursor-pointer flex items-center line-through", !!goal.isArchived && "cursor-not-allowed")}
                                  >
                                    {task.title}
                                     <RecurrenceIcon recurrence={task.recurrence} />
                                    {task.recurrence && <span className="ms-1 text-xs text-primary/80">({t(task.recurrence as string, task.recurrence as string)})</span>}
                                  </label>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}

                        {module.suggestedTasks.length === 0 && (
                          <p className="text-xs text-muted-foreground italic">{t('noSubTasksForModule', "No sub-tasks defined for this module.")}</p>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>
          )}
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground mt-auto pt-4">
          {interpolate(t('goalSetOn', 'Goal set on: {{date}}'), { date: format(parseISO(goal.createdAt), "PPP") })}
        </CardFooter>
      </Card>

      <ResourceForm
        isOpen={isResourceFormOpen}
        onClose={handleCloseResourceForm}
        onSubmit={handleResourceFormSubmit}
        initialData={resourceToEdit ? resourceToEdit : undefined}
        isSubmitting={isSubmittingResource}
      />

      {showGoalHabitLinking && (
        <AddHabitDialog
          isOpen={isAddHabitDialogOpen}
          onClose={() => setIsAddHabitDialogOpen(false)}
          defaultGoalId={goal.id} 
        />
      )}

      {isOwnedByCurrentUser && (
        <ShareGoalDialog
          isOpen={isShareDialogOpen}
          onClose={() => setIsShareDialogOpen(false)}
          goal={goal}
        />
      )}

      {weeklyReportData && (
        <AlertDialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
          <AlertDialogContent className="max-w-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-headline text-xl">{t('weeklyGoalReportDialogTitle', "Weekly Goal Report")}: {weeklyReportData.goalTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('weeklyGoalReportDialogDesc', "Generated on")}: {weeklyReportData.reportDate ? format(parseISO(weeklyReportData.reportDate), "PPP") : "N/A"}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="max-h-[60vh] overflow-y-auto space-y-4 p-1">
              <div>
                <h4 className="font-semibold text-primary">{t('progressSummaryDialogSection', "Progress Summary")}</h4>
                <p className="text-sm whitespace-pre-wrap">{weeklyReportData.progressSummary}</p>
              </div>
              <div>
                <h4 className="font-semibold text-primary">{t('motivationalFeedbackDialogSection', "Motivational Feedback")}</h4>
                <p className="text-sm whitespace-pre-wrap">{weeklyReportData.motivationalFeedback}</p>
              </div>
              <div>
                <h4 className="font-semibold text-primary">{t('nextStepsDialogSection', "Next Step Suggestions")}</h4>
                <p className="text-sm whitespace-pre-wrap">{weeklyReportData.nextStepSuggestions}</p>
              </div>
            </div>
            <AlertDialogFooter className="mt-4 flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={handleDownloadJson} disabled={isDownloadingPdf || isSendingWeeklyReportEmail}>
                <FileJson className="me-2 h-4 w-4" /> {t('downloadJsonBtn', "Download JSON")}
              </Button>
              <Button variant="outline" onClick={handleDownloadPdf} disabled={isDownloadingPdf || isSendingWeeklyReportEmail}>
                {isDownloadingPdf ? (
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : (
                    <Download className="me-2 h-4 w-4" />
                )}
                 {t('downloadPdfBtn', "Download PDF")}
              </Button>
              <Button variant="outline" onClick={handleEmailWeeklyReport} disabled={isSendingWeeklyReportEmail || isDownloadingPdf}>
                {isSendingWeeklyReportEmail ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Mail className="me-2 h-4 w-4" />}
                {t('emailWeeklyGoalReportButton', "Email Report")}
              </Button>
              <AlertDialogCancel>{t('closeBtn', "Close")}</AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
};

export const GoalCard = React.memo(GoalCardComponent);
