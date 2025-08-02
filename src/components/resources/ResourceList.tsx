
"use client";

import type { Resource } from "@/types";
import React, { useState } from "react";
import { ResourceItem } from "./ResourceItem";
import { Button } from "@/components/ui/button";
import { PlusCircle, Paperclip, AlertTriangle } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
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

interface ResourceListProps {
  resources: Resource[];
  onAddResource: () => void;
  onEditResource: (resource: Resource) => void;
  onDeleteResource: (resourceId: string) => void;
  entityType: "task" | "goal";
  isArchived?: boolean; 
}

export function ResourceList({
  resources,
  onAddResource,
  onEditResource,
  onDeleteResource,
  entityType,
  isArchived = false,
}: ResourceListProps) {
  const { t } = useLanguage();
  const [resourceToDelete, setResourceToDelete] = useState<string | null>(null);

  const openDeleteConfirmDialog = (resourceId: string) => {
    setResourceToDelete(resourceId);
  };

  const closeDeleteConfirmDialog = () => {
    setResourceToDelete(null);
  };

  const confirmDelete = () => {
    if (resourceToDelete) {
      onDeleteResource(resourceToDelete);
    }
    closeDeleteConfirmDialog();
  };

  return (
    <div className="mt-3 pt-3 border-t border-border/60">
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-sm font-semibold text-primary flex items-center">
          <Paperclip className="me-2 h-4 w-4" />
          {t('resourcesSectionTitle', "Resources")}
        </h4>
        {!isArchived && (
          <Button variant="outline" size="sm" onClick={onAddResource} className="px-2 py-1 h-auto text-xs" aria-label={t('addResourceAriaLabel', "Add a new resource")}>
            <PlusCircle className="me-1 h-3 w-3" />
            {t('addResourceButton', "Add Resource")}
          </Button>
        )}
      </div>
      {resources && resources.length > 0 ? (
        <ul className="space-y-1">
          {resources.map((resource) => (
            <ResourceItem
              key={resource.id}
              resource={resource}
              onEdit={isArchived ? () => {} : onEditResource}
              onDelete={isArchived ? () => {} : openDeleteConfirmDialog}
              entityType={entityType}
            />
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground italic text-center py-2">
          {t('noResourcesAdded', "No resources added yet.")}
        </p>
      )}

      {resourceToDelete && (
        <AlertDialog open={!!resourceToDelete} onOpenChange={closeDeleteConfirmDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive"/>
                {t('confirmDeleteResourceTitle', "Confirm Delete Resource")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t('confirmDeleteResourceMessage', "Are you sure you want to delete this resource? This action cannot be undone.")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={closeDeleteConfirmDialog}>{t('cancelBtn', "Cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" aria-label={t('confirmDeleteResourceBtnAriaLabel', "Confirm deletion of resource")}>
                {t('deleteBtn', "Delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

