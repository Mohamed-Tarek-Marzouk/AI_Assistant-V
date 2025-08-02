
"use client";

import type { Priority } from "@/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Filter } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

interface TaskFiltersProps {
  selectedPriority: Priority | "All";
  onPriorityChange: (priority: Priority | "All") => void;
}

const priorities: (Priority | "All")[] = ["All", "High", "Medium", "Low"];

export function TaskFilters({ selectedPriority, onPriorityChange }: TaskFiltersProps) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 border-b">
      <div className="flex items-center gap-2">
        <Filter className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-md font-semibold font-headline">{t('taskFilters_filterByPriority', "Filter by Priority")}</h3>
      </div>
      <RadioGroup
        defaultValue="All"
        value={selectedPriority}
        onValueChange={(value) => onPriorityChange(value as Priority | "All")}
        className="flex flex-wrap gap-2"
      >
        {priorities.map((priority) => (
          <div key={priority} className="flex items-center space-x-2">
            <RadioGroupItem value={priority} id={`priority-${priority}`} />
            <Label htmlFor={`priority-${priority}`} className="cursor-pointer">
              {priority === "All" ? t('priority_all', "All") : t(`priority_${priority.toLowerCase()}` as any, priority)}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
}
