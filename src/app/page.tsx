
"use client";
import { MainLayout } from "@/components/layout/main-layout";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { useLanguage } from "@/contexts/language-context"; // Import useLanguage
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton

export default function DashboardPage() {
  const { t, isLoadingTranslations } = useLanguage(); // Use language context

  if (isLoadingTranslations) {
    // Consistent skeleton with DashboardOverview's loading state
    return (
        <MainLayout>
            <div className="space-y-8">
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-6 w-2/3 mt-2" />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Skeleton className="h-32 w-full" /> 
                    <Skeleton className="h-[400px] w-full" /> 
                </div>
                <div className="lg:col-span-1 space-y-4">
                    <Skeleton className="h-8 w-1/2 mt-6" /> 
                    <Skeleton className="h-24 w-full" /> 
                    <Skeleton className="h-24 w-full" /> 
                </div>
                </div>
            </div>
        </MainLayout>
    );
  }

  return (
    <MainLayout>
      <DashboardOverview />
    </MainLayout>
  );
}
