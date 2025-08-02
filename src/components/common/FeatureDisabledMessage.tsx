
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EyeOff, Settings } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/language-context';
import { interpolate } from '@/lib/utils';

interface FeatureDisabledMessageProps {
  featureNameKey: string;
  defaultFeatureName: string;
  settingsLinkTextKey?: string;
  defaultSettingsLinkText?: string;
}

export function FeatureDisabledMessage({
  featureNameKey,
  defaultFeatureName,
  settingsLinkTextKey = "goToSettingsButton",
  defaultSettingsLinkText = "Go to Settings"
}: FeatureDisabledMessageProps) {
  const { t } = useLanguage();
  const featureName = t(featureNameKey, defaultFeatureName);

  return (
    <div className="flex items-center justify-center h-[calc(100vh-10rem)]">
        <Card className="w-full max-w-md text-center shadow-lg">
        <CardHeader>
            <EyeOff className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <CardTitle className="font-headline text-2xl">
            {interpolate(t('featureDisabledMessageTitle', '{{featureName}} Disabled'), { featureName })}
            </CardTitle>
        </CardHeader>
        <CardContent>
            <CardDescription className="text-base">
            {interpolate(t('featureDisabledMessageDesc', 'The {{featureName}} feature is currently turned off in your settings.'), { featureName })}
            </CardDescription>
            <CardDescription className="text-base mt-2">
            {t('featureDisabledEnableInSettings', "If you'd like to use it, you can enable it in your user preferences.")}
            </CardDescription>
        </CardContent>
        <CardFooter className="justify-center">
            <Button asChild variant="default">
                <Link href="/settings" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    {t(settingsLinkTextKey, defaultSettingsLinkText)}
                </Link>
            </Button>
        </CardFooter>
        </Card>
    </div>
  );
}
