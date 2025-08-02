
"use client";

import type { Resource } from "@/types";
import React from "react";
import { Button } from "@/components/ui/button";
import { ResourceIcon } from "@/components/common/ResourceIcon";
import { Edit3, Trash2, ExternalLink } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { interpolate } from "@/lib/utils";

interface ResourceItemProps {
  resource: Resource;
  onEdit: (resource: Resource) => void;
  onDelete: (resourceId: string) => void;
  entityType: "task" | "goal"; 
}

export function ResourceItem({ resource, onEdit, onDelete, entityType }: ResourceItemProps) {
  const { t } = useLanguage();

  const handleEdit = () => {
    onEdit(resource);
  };

  const handleDelete = () => {
    onDelete(resource.id);
  };

  const translatedEntityType = entityType === "task" ? t('taskEntityType', "task") : t('goalEntityType', "goal");

  return (
    <li className="flex items-center justify-between p-2 border-b border-border/50 hover:bg-accent/50 rounded-md transition-colors duration-150">
      <div className="flex items-center gap-2 overflow-hidden">
        <ResourceIcon type={resource.type} className="h-5 w-5 text-muted-foreground flex-shrink-0" />
        <Link
          href={resource.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-primary hover:underline truncate flex items-center gap-1"
          title={interpolate(t('resourceItemOpenLinkTooltip', "Open resource '{{title}}' in new tab"), { title: resource.title })}
        >
          <span className="truncate">{resource.title}</span>
          <ExternalLink className="h-3 w-3 flex-shrink-0" />
        </Link>
      </div>
      <div className="flex items-center flex-shrink-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleEdit}
          className="h-7 w-7"
          aria-label={interpolate(t('resourceItemEditAriaLabel', `Edit resource '{{resourceTitle}}' for this {{entityType}}`), { resourceTitle: resource.title, entityType: translatedEntityType })}
        >
          <Edit3 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDelete}
          className="h-7 w-7 text-destructive hover:text-destructive/90"
          aria-label={interpolate(t('resourceItemDeleteAriaLabel', `Delete resource '{{resourceTitle}}' for this {{entityType}}`), { resourceTitle: resource.title, entityType: translatedEntityType })}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}

