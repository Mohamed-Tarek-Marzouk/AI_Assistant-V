
"use client";

import { DailyReportGenerator } from "@/components/reports/daily-report-generator";
import { useLanguage } from "@/contexts/language-context";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserSettings } from "@/contexts/user-settings-context";
import { FeatureDisabledMessage } from "@/components/common/FeatureDisabledMessage";
import { ClipboardList } from "lucide-react";

export default function ReportsPage() {
  const { t, isLoadingTranslations } = useLanguage();
  const { settings: userSettings, isLoadingSettings } = useUserSettings();

  if (isLoadingTranslations || isLoadingSettings) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-8 w-8 text-primary" />
          <Skeleton className="h-10 w-1/3" />
        </div>
        <Skeleton className="h-64 w-full max-w-2xl mx-auto" />
      </div>
    );
  }

  if (!userSettings?.enableReports) {
    return <FeatureDisabledMessage featureNameKey="featureReportsDisabledName" defaultFeatureName="Reporting Features" />;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <ClipboardList className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold font-headline tracking-tight">{t('dailyReports', 'Daily Reports')}</h1>
      </div>
      <DailyReportGenerator />
    </div>
  );
}
