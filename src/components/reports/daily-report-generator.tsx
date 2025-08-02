
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useTasks } from '@/contexts/task-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, ClipboardList, Sparkles, Download, Mail, WifiOff, Volume2 } from 'lucide-react';
import { generateDailyReport, type DailyReportInput, type DailyReportOutput } from '@/ai/flows/daily-performance-report';
import { textToSpeech } from '@/ai/flows/text-to-speech-flow';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

const ARABIC_FONT_FILE_NAME = 'NotoSansArabic-Regular.ttf'; 
const ARABIC_FONT_ALIAS = 'CustomArabicFont';

export function DailyReportGenerator() {
  const { tasks, isLoading: tasksLoading } = useTasks();
  const { currentUser, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const { t, isLoadingTranslations, locale } = useLanguage();

  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [report, setReport] = useState<DailyReportOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const [completedTasksForReport, setCompletedTasksForReport] = useState<string[]>([]);
  const [pendingTasksForReport, setPendingTasksForReport] = useState<string[]>([]);
  const [upcomingTasksForReport, setUpcomingTasksForReport] = useState<string[]>([]);

  const handleGenerateReport = useCallback(async () => {
    setIsGeneratingReport(true);
    setError(null);
    setReport(null);
    setAudioUrl(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(t('errorOfflineFeature', "This feature requires an internet connection."));
      setIsGeneratingReport(false);
      toast({
        variant: "destructive",
        title: t('errorOfflineTitle', "Offline"),
        description: t('errorOfflineFeature', "This feature requires an internet connection."),
      });
      return;
    }

    const completedToday = tasks.filter(task => task.completed).map(task => task.title);
    const pendingToday = tasks.filter(task => !task.completed).map(task => task.title);
    const upcomingToday = tasks
      .filter(task => !task.completed && task.dueDate && new Date(task.dueDate) > new Date())
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 5)
      .map(task => task.title);

    setCompletedTasksForReport(completedToday);
    setPendingTasksForReport(pendingToday);
    setUpcomingTasksForReport(upcomingToday);

    if (completedToday.length === 0 && pendingToday.length === 0 && upcomingToday.length === 0) {
        setError(t('dailyReportErrorNoTasks', "No tasks found for today or upcoming. Please add or complete some tasks to generate a report."));
        setIsGeneratingReport(false);
        return;
    }

    const input: DailyReportInput = {
      completedTasks: completedToday,
      pendingTasks: pendingToday,
      language: locale,
    };

    try {
      const result = await generateDailyReport(input);
      setReport(result);
      
      // For achievement tracking
      const newCount = (parseInt(sessionStorage.getItem('generatedReportCount') || '0', 10) || 0) + 1;
      sessionStorage.setItem('generatedReportCount', String(newCount));
      window.dispatchEvent(new CustomEvent('statsUpdated'));

    } catch (e: any) {
      console.error("Error generating report:", e);
      let errorMsgKey = 'dailyReportErrorGenerationFailed'; 
      let titleKey = 'aiErrorGenericTitle'; 

      if (e.message) {
        const lowerCaseMessage = e.message.toLowerCase();
        if (lowerCaseMessage.includes('429') || lowerCaseMessage.includes('quota') || lowerCaseMessage.includes('too many requests')) {
          errorMsgKey = 'aiErrorRateLimitDesc';
          titleKey = 'aiErrorRateLimitTitle';
        } else if (lowerCaseMessage.includes('503') || lowerCaseMessage.includes('service unavailable') || lowerCaseMessage.includes('overloaded')) {
          errorMsgKey = 'aiErrorServiceOverloadedDesc';
          titleKey = 'aiErrorServiceOverloadedTitle';
        } else if (typeof navigator !== 'undefined' && !navigator.onLine) { // Check again
            errorMsgKey = 'errorOfflineFeature';
            titleKey = 'errorOfflineTitle';
        }
      }
      setError(t(errorMsgKey, "Failed to generate the daily report. Please try again.")); 
    } finally {
      setIsGeneratingReport(false);
    }
  }, [tasks, locale, t, toast]);

  const handleReadAloud = useCallback(async () => {
    if (!report || !report.summary) return;

    setIsGeneratingAudio(true);
    setAudioUrl(null);
    
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
        toast({
            variant: "destructive",
            title: t('errorOfflineTitle', "Offline"),
            description: t('errorOfflineFeature', "This feature requires an internet connection."),
        });
        setIsGeneratingAudio(false);
        return;
    }

    try {
        const result = await textToSpeech({ text: report.summary, language: locale });
        setAudioUrl(result.audioDataUri);
    } catch (e: any) {
        console.error("Error generating audio:", e);
        toast({
            variant: "destructive",
            title: t('errorTTSGenericTitle', "Audio Generation Failed"),
            description: t('errorTTSGenericDesc', "Could not generate audio for the report."),
        });
    } finally {
        setIsGeneratingAudio(false);
    }
  }, [report, locale, t, toast]);

  const handleDownloadPdf = useCallback(async () => {
    if (!report) return;
    setIsDownloadingPdf(true);

    const doc = new jsPDF() as jsPDFWithAutoTable;
    const reportDate = new Date().toLocaleDateString();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - 2 * margin;
    let currentFont = 'Helvetica'; 
    let textXPosition = margin;
    let textAlign: "left" | "center" | "right" = "left";


    if (locale === 'ar') {
      textAlign = 'right';
      textXPosition = pageWidth - margin;
      try {
        const fontResponse = await fetch(`/fonts/${ARABIC_FONT_FILE_NAME}`);
        if (!fontResponse.ok) {
          throw new Error(`Failed to fetch Arabic font: ${fontResponse.statusText}`);
        }
        const fontArrayBuffer = await fontResponse.arrayBuffer();
        let binary = '';
        const bytes = new Uint8Array(fontArrayBuffer);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const fontBase64 = btoa(binary);
        
        doc.addFileToVFS(ARABIC_FONT_FILE_NAME, fontBase64);
        doc.addFont(ARABIC_FONT_FILE_NAME, ARABIC_FONT_ALIAS, 'normal');
        doc.setFont(ARABIC_FONT_ALIAS, 'normal');
        currentFont = ARABIC_FONT_ALIAS;
      } catch (fontError) {
        console.error("Error loading/embedding Arabic font for Daily Report:", fontError);
        toast({
          variant: "destructive",
          title: t('pdfFontErrorTitle', "PDF Font Error"),
          description: t('pdfFontErrorDesc', "Could not load the custom Arabic font. PDF may render Arabic incorrectly."),
        });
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

    doc.setFontSize(18);
    doc.text(`${t('dailyReportPdfTitle', "Daily Performance Report")} - ${reportDate}`, textXPosition, 22, { lang: locale, align: textAlign });

    let yPos = 35;

    const addSection = (titleKey: string, defaultTitle: string, content: string) => {
      if (!content) return;
      if (yPos > 260) {
        doc.addPage();
        yPos = 20;
        doc.setFont(currentFont, 'normal');
      }
      doc.setFontSize(14);
      doc.text(t(titleKey, defaultTitle), textXPosition, yPos, { lang: locale, align: textAlign });
      yPos += 7;
      doc.setFontSize(10);
      const splitContent = doc.splitTextToSize(content, contentWidth);
      doc.text(splitContent, textXPosition, yPos, { lang: locale, align: textAlign });
      yPos += (splitContent.length * 5) + 10;
    };

    const addTasksTable = (titleKey: string, defaultTitle: string, taskTitles: string[]) => {
        if (yPos > 240) {
            doc.addPage();
            yPos = 20;
            doc.setFont(currentFont, 'normal');
        }
        doc.setFontSize(14);
        doc.text(t(titleKey, defaultTitle), textXPosition, yPos, { lang: locale, align: textAlign });
        yPos += 7;

        if (taskTitles.length > 0) {
            doc.autoTable({
                startY: yPos,
                head: [[t(titleKey, defaultTitle)]], 
                body: taskTitles.map(task => [task]),
                theme: 'striped',
                styles: { fontSize: 10, font: currentFont, fontStyle: 'normal', cellPadding: 1.5 },
                headStyles: { fillColor: [64, 149, 237], font: currentFont, fontStyle: 'normal', fontSize: 11 },
                margin: { top: yPos, left: margin, right: margin }, 
                tableWidth: 'auto',
                didDrawPage: (data) => { doc.setFont(currentFont, 'normal'); }, 
                didParseCell: function (hookData) {
                    if (hookData.section === 'head' || hookData.section === 'body') {
                        hookData.cell.styles.font = currentFont; 
                        hookData.cell.styles.halign = locale === 'ar' ? 'right' : 'left';
                    }
                }
            });
            yPos = (doc as any).lastAutoTable.finalY + 10;
        } else {
            doc.setFontSize(10);
            doc.text(t('noTasksInCategory', "No tasks in this category."), textXPosition, yPos, { lang: locale, align: textAlign });
            yPos += 10;
        }
    };

    addSection('dailyReportPdfSummary', "Summary", report.summary);
    addSection('dailyReportPdfInsights', "AI Productivity Insights", report.aiInsights || "");
    addSection('dailyReportPdfSuggestions', "Suggestions for Next Day", report.suggestionsForNextDay || "");

    addTasksTable('dailyReportPdfCompletedTasks', "Completed Tasks Today", completedTasksForReport);
    addTasksTable('dailyReportPdfPendingTasks', "Pending Tasks", pendingTasksForReport);
    if(upcomingTasksForReport.length > 0) {
        addTasksTable('dailyReportPdfUpcomingTasks', "Upcoming Tasks (Snapshot)", upcomingTasksForReport);
    }

    doc.save(`TEKAM_Daily_Report_${reportDate.replace(/\//g, '-')}.pdf`);
    setIsDownloadingPdf(false);
  }, [report, t, locale, completedTasksForReport, pendingTasksForReport, upcomingTasksForReport, toast]);

  const handleEmailReport = useCallback(async () => {
    // This functionality is disabled for static export.
    // It needs to be implemented via a serverless function.
    toast({
      title: t('featureUnavailableTitle', "Feature Unavailable"),
      description: t('featureUnavailableStaticExportDesc', "Emailing reports requires a server and has been disabled for this mobile-ready build."),
      variant: "default",
    });
  }, [t, toast]);


  if (tasksLoading || authLoading || isLoadingTranslations) {
    return (
        <Card className="w-full max-w-2xl mx-auto shadow-lg">
            <CardHeader>
                <Skeleton className="h-7 w-3/4 mb-1" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent className="space-y-6">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
            </CardContent>
        </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-primary" />
            <CardTitle className="font-headline text-xl">{t('dailyPerformanceReportTitle', "Daily Performance Report")}</CardTitle>
        </div>
        <CardDescription>{t('dailyPerformanceReportDescription', "Generate an AI-powered summary of your day, insights, and suggestions.")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Button onClick={handleGenerateReport} disabled={isGeneratingReport || isSendingEmail || isDownloadingPdf} className="w-full">
          {isGeneratingReport ? (
            <>
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
              {t('dailyReportButtonGenerating', "Generating Report...")}
            </>
          ) : (
            <>
              <Sparkles className="me-2 h-4 w-4" />
              {t('dailyReportButtonGenerate', "Generate Today's Report")}
            </>
          )}
        </Button>

        {error && (
          <Alert variant="destructive">
            {error === t('errorOfflineFeature') ? <WifiOff className="h-5 w-5 me-2 inline-block" /> : null}
            <AlertTitle>{error === t('errorOfflineFeature') ? t('errorOfflineTitle') : t('errorTitle', "Error")}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {report && (
          <div className="space-y-4 p-4 border rounded-md bg-card/50 dark:bg-card/20 animate-in fade-in-50 duration-500">
            <div>
              <h3 className="font-semibold font-headline text-lg mb-2">{t('dailyReportSectionSummary', "Summary")}</h3>
              <p className="text-sm whitespace-pre-wrap">{report.summary}</p>
            </div>
            <div>
              <h3 className="font-semibold font-headline text-lg mb-2">{t('dailyReportSectionInsights', "AI Productivity Insights")}</h3>
              <p className="text-sm whitespace-pre-wrap">{report.aiInsights || ""}</p>
            </div>
            <div>
              <h3 className="font-semibold font-headline text-lg mb-2">{t('dailyReportSectionSuggestions', "Suggestions for Next Day")}</h3>
              <p className="text-sm whitespace-pre-wrap">{report.suggestionsForNextDay || ""}</p>
            </div>

            {audioUrl && (
                <div className="mt-4">
                    <audio controls src={audioUrl} className="w-full">
                        {t('audioPlayerNotSupported', "Your browser does not support the audio element.")}
                    </audio>
                </div>
            )}
            
            <div className="flex flex-wrap gap-2 mt-4">
                <Button onClick={handleReadAloud} variant="outline" disabled={isGeneratingReport || isGeneratingAudio || isSendingEmail || isDownloadingPdf}>
                    {isGeneratingAudio ? (
                        <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Volume2 className="me-2 h-4 w-4" />
                    )}
                    {t('dailyReportButtonReadAloud', "Read Aloud")}
                </Button>
                <Button onClick={handleDownloadPdf} variant="outline" disabled={isGeneratingReport || isSendingEmail || isDownloadingPdf}>
                    {isDownloadingPdf ? (
                        <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Download className="me-2 h-4 w-4" />
                    )}
                    {t('dailyReportButtonDownloadPdf', "Download PDF")}
                </Button>
                <Button onClick={handleEmailReport} variant="outline" disabled={isGeneratingReport || isSendingEmail || isDownloadingPdf}>
                    {isSendingEmail ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Mail className="me-2 h-4 w-4" />}
                    {t('dailyReportButtonEmail', "Email Report")}
                </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
