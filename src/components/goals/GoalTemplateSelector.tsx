
"use client";

import React, { useState } from 'react';
import { useLanguage } from "@/contexts/language-context";
import { useGoals } from "@/contexts/goal-context";
import { goalTemplates } from "@/config/goal-templates";
import type { GoalTemplate } from "@/types";
import { GoalTemplateCard } from './GoalTemplateCard';
import { FileQuestion } from 'lucide-react';

export function GoalTemplateSelector() {
  const { t } = useLanguage();
  const { addGoalFromTemplate } = useGoals();
  const [isAdding, setIsAdding] = useState<string | null>(null);

  const handleSelectTemplate = async (template: GoalTemplate) => {
    setIsAdding(template.id);
    await addGoalFromTemplate(template);
    setIsAdding(null);
  };

  if (!goalTemplates || goalTemplates.length === 0) {
    return null;
  }
  
  return (
    <div className="space-y-6">
       <div>
         <h2 className="text-2xl font-bold font-headline tracking-tight flex items-center gap-2">
           <FileQuestion className="h-7 w-7 text-primary" />
           {t('goalTemplatesTitle', "Start with a Template")}
         </h2>
         <p className="text-muted-foreground mt-1">
          {t('goalTemplatesSubtitle', "Kick-start your journey by choosing one of our pre-built goal plans.")}
        </p>
       </div>
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {goalTemplates.map((template) => (
          <GoalTemplateCard
            key={template.id}
            template={template}
            onSelect={handleSelectTemplate}
            isAdding={isAdding === template.id}
          />
        ))}
      </div>
    </div>
  );
}
