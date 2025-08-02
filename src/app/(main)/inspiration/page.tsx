
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/contexts/language-context';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserSettings } from '@/contexts/user-settings-context';
import { FeatureDisabledMessage } from '@/components/common/FeatureDisabledMessage';
import { DailyTipCard } from '@/components/dashboard/daily-tip-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lightbulb, MessageSquareQuote, Brain, WifiOff, AlertTriangle } from 'lucide-react';
import { generateInspiration, type InspirationInput, type InspirationOutput } from '@/ai/flows/inspiration-generator';

type DynamicInspiration = {
  quote: { text: string; author: string; };
  productivityIdea: { title: string; description: string; };
}

export default function InspirationPage() {
  const { t, isLoadingTranslations, locale } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();

  const [dynamicContent, setDynamicContent] = useState<DynamicInspiration | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInspiration = useCallback(async () => {
    if (!userSettings?.enableInspirationMode) {
      setIsLoadingContent(false);
      return;
    }

    setIsLoadingContent(true);
    setError(null);

    const sessionKey = `dailyInspiration-${locale}-${new Date().toDateString()}`;
    const cachedData = sessionStorage.getItem(sessionKey);

    if (cachedData) {
      try {
        setDynamicContent(JSON.parse(cachedData));
        setIsLoadingContent(false);
        return;
      } catch (e) {
        sessionStorage.removeItem(sessionKey); // Clear corrupted data
      }
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(t('errorOfflineFeature', "This feature requires an internet connection."));
      setIsLoadingContent(false);
      return;
    }

    try {
      const input: InspirationInput = { language: locale };
      const result = await generateInspiration(input);
      setDynamicContent(result);
      sessionStorage.setItem(sessionKey, JSON.stringify(result));
    } catch (e: any) {
      console.error("Error generating inspiration content:", e);
      let errorMsgKey = 'aiErrorGenericDesc';
      if (e.message?.toLowerCase().includes('429') || e.message?.toLowerCase().includes('quota')) {
        errorMsgKey = 'aiErrorRateLimitDesc';
      } else if (e.message?.toLowerCase().includes('503') || e.message?.toLowerCase().includes('overloaded')) {
        errorMsgKey = 'aiErrorServiceOverloadedDesc';
      }
      setError(t(errorMsgKey, "Failed to get daily inspiration."));
    } finally {
      setIsLoadingContent(false);
    }
  }, [locale, t, userSettings?.enableInspirationMode]);

  useEffect(() => {
    if (!isLoadingSettings && !isLoadingTranslations) {
      fetchInspiration();
    }
  }, [fetchInspiration, isLoadingSettings, isLoadingTranslations]);

  if (isLoadingTranslations || isLoadingSettings) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-8 w-8 text-primary" />
          <Skeleton className="h-10 w-1/2" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (!userSettings?.enableInspirationMode) {
    return <FeatureDisabledMessage featureNameKey="featureInspirationDisabledName" defaultFeatureName="Inspiration Mode" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
           <Lightbulb className="h-8 w-8 text-primary" />
           <h1 className="text-3xl font-bold font-headline tracking-tight">{t('inspirationPageTitle', 'Inspiration Mode')}</h1>
        </div>
        <p className="text-muted-foreground">
          {t('inspirationPageSubtitle', "Find daily motivation, tips, and ideas to boost your productivity and well-being.")}
        </p>
      </div>

      <DailyTipCard />

      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="h-6 w-6 text-primary" />
            <CardTitle className="font-headline text-xl">{t('inspirationMotivationalQuoteSectionTitle', "Motivational Quote")}</CardTitle>
          </div>
          <CardDescription>{t('quoteCardDescription', "A thought to ponder for your day.")}</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingContent ? (
            <Skeleton className="h-12 w-full" />
          ) : error ? (
            <div className="flex items-center gap-2 text-destructive">
              {error === t('errorOfflineFeature') ? <WifiOff className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
              <p className="text-sm">{error}</p>
            </div>
          ) : dynamicContent ? (
            <blockquote className="italic text-muted-foreground border-s-4 border-primary ps-4 py-2">
              "{dynamicContent.quote.text}" - {dynamicContent.quote.author}
            </blockquote>
          ) : (
             <p className="text-sm text-muted-foreground">{t('inspirationNoContent', "No content available right now.")}</p>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            <CardTitle className="font-headline text-xl">{t('inspirationProductivityIdeaSectionTitle', "Productivity Idea")}</CardTitle>
          </div>
          <CardDescription>{t('ideaCardDescription', "Try this to enhance your workflow.")}</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingContent ? (
            <div className="space-y-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : error ? (
             <div className="flex items-center gap-2 text-destructive">
               {error === t('errorOfflineFeature') ? <WifiOff className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
              <p className="text-sm">{error}</p>
            </div>
          ) : dynamicContent ? (
            <p className="text-sm text-muted-foreground">
              <strong>{dynamicContent.productivityIdea.title}:</strong> {dynamicContent.productivityIdea.description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{t('inspirationNoContent', "No content available right now.")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
