
"use client";

import type { Task, Priority, Translations } from "@/types"; // Added Translations
import React, { useState, useMemo, useEffect } from "react"; // Added useEffect
import { TaskCard } from "./task-card";
import { TaskFilters } from "./task-filters";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Search, FolderKanban, AlertCircle, ListX, FilterX, ClipboardPlus } from "lucide-react";
import { useLanguage } from "@/contexts/language-context"; // Added
import { format, isToday, isTomorrow, isPast, differenceInDays, startOfWeek, endOfWeek, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

interface TaskListProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onStartFocus?: (task: Task) => void;
  showFilters?: boolean;
  showSearch?: boolean;
  listTitle?: string;
  enableGrouping?: boolean; 
  singleColumnLayout?: boolean; // New prop
}

type SortOption = "dueDate" | "priority" | "title" | "createdAt";

// Translation keys for group headers
const groupHeaderKeys = {
  overdue: "taskGroup_overdue",
  today: "taskGroup_today",
  tomorrow: "taskGroup_tomorrow",
  thisWeek: "taskGroup_thisWeek",
  later: "taskGroup_later",
  noDueDate: "taskGroup_noDueDate",
  completed: "taskGroup_completed",
};

const SEARCH_DEBOUNCE_DELAY = 300; // 300ms debounce

export function TaskList({
  tasks: originalTasks,
  onEditTask,
  onStartFocus,
  showFilters = true,
  showSearch = true,
  listTitle,
  enableGrouping = true, 
  singleColumnLayout = false, // Default for new prop
}: TaskListProps) {
  const [selectedPriority, setSelectedPriority] = useState<Priority | "All">("All");
  const [sortOption, setSortOption] = useState<SortOption>("createdAt");
  
  const [inputValue, setInputValue] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  
  const { t, isLoadingTranslations } = useLanguage();

  useEffect(() => {
    const timerId = setTimeout(() => {
      setSearchTerm(inputValue);
    }, SEARCH_DEBOUNCE_DELAY);

    return () => {
      clearTimeout(timerId);
    };
  }, [inputValue]);


  const processedTasks = useMemo(() => {
    let filtered = originalTasks;

    if (selectedPriority !== "All") {
      filtered = filtered.filter((task) => task.priority === selectedPriority);
    }

    if (searchTerm) {
      filtered = filtered.filter((task) =>
        task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (task.notes && task.notes.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    return filtered;
  }, [originalTasks, selectedPriority, searchTerm]);

  const groupedTasks = useMemo(() => {
    if (!enableGrouping) return {};

    const today = new Date();
    const groups: Record<string, Task[]> = {
      [groupHeaderKeys.overdue]: [],
      [groupHeaderKeys.today]: [],
      [groupHeaderKeys.tomorrow]: [],
      [groupHeaderKeys.thisWeek]: [],
      [groupHeaderKeys.later]: [],
      [groupHeaderKeys.noDueDate]: [],
      [groupHeaderKeys.completed]: [],
    };

    const tasksToGroup = [...processedTasks]; 

    tasksToGroup.forEach(task => {
      if (task.completed) {
        groups[groupHeaderKeys.completed].push(task);
        return;
      }

      if (!task.dueDate) {
        groups[groupHeaderKeys.noDueDate].push(task);
        return;
      }

      const dueDate = parseISO(task.dueDate);
      if (isPast(dueDate) && !isToday(dueDate)) {
        groups[groupHeaderKeys.overdue].push(task);
      } else if (isToday(dueDate)) {
        groups[groupHeaderKeys.today].push(task);
      } else if (isTomorrow(dueDate)) {
        groups[groupHeaderKeys.tomorrow].push(task);
      } else {
        const startOfThisWeek = startOfWeek(today, { weekStartsOn: 1 }); 
        const endOfThisWeek = endOfWeek(today, { weekStartsOn: 1 });
        if (dueDate >= startOfThisWeek && dueDate <= endOfThisWeek) {
          groups[groupHeaderKeys.thisWeek].push(task);
        } else {
          groups[groupHeaderKeys.later].push(task);
        }
      }
    });

    for (const groupName in groups) {
      if (groupName !== groupHeaderKeys.completed) {
        groups[groupName].sort((a, b) => {
          switch (sortOption) {
            case "dueDate":
              if (!a.dueDate) return 1;
              if (!b.dueDate) return -1;
              return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
            case "priority":
              const priorityOrder: Record<Priority, number> = { High: 1, Medium: 2, Low: 3 };
              return priorityOrder[a.priority] - priorityOrder[b.priority];
            case "title":
              return a.title.localeCompare(b.title);
            case "createdAt":
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            default:
              return 0;
          }
        });
      } else {
         groups[groupName].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    }
    return groups;
  }, [processedTasks, sortOption, enableGrouping]); 

  const filteredAndSortedTasksForFlatList = useMemo(() => {
    if (enableGrouping) return []; 

    return [...processedTasks].sort((a,b) => {
      if (a.completed && !b.completed) return 1;
      if (!a.completed && b.completed) return -1;

      switch (sortOption) {
        case "dueDate":
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case "priority":
          const priorityOrder: Record<Priority, number> = { High: 1, Medium: 2, Low: 3 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        case "title":
          return a.title.localeCompare(b.title);
        case "createdAt":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return 0;
      }
    });
  }, [processedTasks, sortOption, enableGrouping]);

  const gridClasses = singleColumnLayout 
    ? "space-y-4" 
    : "grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  if (isLoadingTranslations) {
    return <div className="space-y-4">
        <div className="flex justify-between items-center p-4 border rounded-lg bg-card h-20 animate-pulse"></div>
        <div className="h-10 w-1/3 bg-muted animate-pulse rounded-md my-4"></div>
        <div className={gridClasses}> {/* Use dynamic gridClasses here for skeleton */}
            <div className="h-48 bg-muted animate-pulse rounded-lg"></div>
            <div className="h-48 bg-muted animate-pulse rounded-lg"></div>
        </div>
    </div>;
  }

  const hasAnyTasksInGroups = enableGrouping && Object.values(groupedTasks).some(group => group.length > 0);
  const hasAnyTasksInFlatList = !enableGrouping && filteredAndSortedTasksForFlatList.length > 0;

  return (
    <div className="space-y-6">
      {listTitle && <h2 className="text-2xl font-headline font-semibold">{listTitle}</h2>}
      
      {(showFilters || showSearch) && (
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center p-4 border rounded-lg bg-card shadow">
          {showFilters && <TaskFilters selectedPriority={selectedPriority} onPriorityChange={setSelectedPriority} />}
          
          <div className="flex-grow md:flex-grow-0 md:ms-auto w-full md:w-auto flex flex-col sm:flex-row gap-4 items-center">
            {showSearch && (
              <div className="relative w-full sm:w-64">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search"
                  placeholder={t('searchTasksPlaceholder', "Search tasks...")}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="ps-10"
                />
              </div>
            )}
            <Select value={sortOption} onValueChange={(value) => setSortOption(value as SortOption)}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={t('sortByPlaceholder', "Sort by")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt">{t('sortOption_createdAt', "Creation Date")}</SelectItem>
                <SelectItem value="dueDate">{t('sortOption_dueDate', "Due Date")}</SelectItem>
                <SelectItem value="priority">{t('sortOption_priority', "Priority")}</SelectItem>
                <SelectItem value="title">{t('sortOption_title', "Title")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {enableGrouping ? (
        hasAnyTasksInGroups ? (
          Object.entries(groupedTasks).map(([groupKey, groupTasks]) => (
            groupTasks.length > 0 && (
              <div key={groupKey} className="space-y-3 pt-3">
                <h3 className="text-lg font-semibold font-headline ps-1 border-b pb-2 mb-3 text-primary">
                  {t(groupKey as keyof Translations, groupKey.replace("taskGroup_", "").replace(/([A-Z])/g, ' $1').trim())}
                </h3>
                <div className={gridClasses}> {/* Use dynamic gridClasses here */}
                  {groupTasks.map((task) => (
                    <TaskCard key={task.id} task={task} onEdit={onEditTask} onStartFocus={onStartFocus} />
                  ))}
                </div>
              </div>
            )
          ))
        ) : (
          <div className="text-center py-10 border-2 border-dashed rounded-lg mt-6">
            <FolderKanban className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-lg font-semibold">{t('taskListEmptyState_noMatchingTasks_title', "No Tasks Match")}</p>
            <p className="text-sm text-muted-foreground">{t('taskListEmptyState_noMatchingTasks_desc', "Try adjusting your filters or search term, or add some new tasks!")}</p>
          </div>
        )
      ) : ( 
        hasAnyTasksInFlatList ? (
          <div className={gridClasses}> {/* Use dynamic gridClasses here */}
            {filteredAndSortedTasksForFlatList.map((task) => (
              <TaskCard key={task.id} task={task} onEdit={onEditTask} onStartFocus={onStartFocus} />
            ))}
          </div>
        ) : (
           originalTasks.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed rounded-lg mt-6">
              <ClipboardPlus className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-lg font-semibold">{t('taskListEmptyState_noTasksYet_title', "No Tasks Yet!")}</p>
              <p className="text-sm text-muted-foreground">{ listTitle ? t('taskListEmptyState_noTasksYetForView_desc', "No tasks for this view yet. Add some!") : t('taskListEmptyState_noTasksYet_desc', "Add your first task to get started!")}</p>
            </div>
           ) : (
            <div className="text-center py-10 border-2 border-dashed rounded-lg mt-6">
              <FilterX className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-lg font-semibold">{t('taskListEmptyState_noMatchingTasks_title', "No Tasks Match")}</p>
              <p className="text-sm text-muted-foreground">{t('taskListEmptyState_noMatchingTasks_desc', "Try adjusting your filters or search term.")}</p>
            </div>
           )
        )
      )}
    </div>
  );
}
