
"use client";

import type { GoalTemplate } from "@/types";
import { useLanguage } from "@/contexts/language-context";
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Rocket } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import { interpolate } from "@/lib/utils";

interface GoalTemplateCardProps {
  template: GoalTemplate;
  onSelect: (template: GoalTemplate) => void;
  isAdding: boolean;
}

export function GoalTemplateCard({ template, onSelect, isAdding }: GoalTemplateCardProps) {
  const { t, isLoadingTranslations } = useLanguage();

  if (isLoadingTranslations) {
    return (
        <Card className="flex flex-col justify-between">
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full mt-2" />
                <Skeleton className="h-4 w-2/3 mt-1" />
            </CardHeader>
            <CardFooter>
                 <Skeleton className="h-10 w-full" />
            </CardFooter>
        </Card>
    );
  }

  const title = t(template.titleKey, template.id);
  const description = t(template.descriptionKey, "A great goal to achieve.");
  const category = t(template.categoryKey, "General");

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col justify-between">
      <CardHeader>
        <CardTitle className="text-lg font-headline flex items-center gap-2">
            <Rocket className="h-5 w-5 text-primary"/>
            {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button onClick={() => onSelect(template)} className="w-full" disabled={isAdding}>
          {isAdding ? t('goalTemplateAddingButton', "Adding...") : t('goalTemplateUseButton', "Use Template")}
        </Button>
      </CardFooter>
    </Card>
  );
}
