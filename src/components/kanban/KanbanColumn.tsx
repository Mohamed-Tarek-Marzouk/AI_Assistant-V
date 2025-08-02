
"use client";

import type { Task, TaskStatus } from "@/types";
import { TaskCard } from "@/components/tasks/task-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

interface KanbanColumnProps {
  title: string;
  tasks: Task[];
  statusKey: TaskStatus;
  onEditTask: (task: Task) => void;
  onStartFocus?: (task: Task) => void;
}

export function KanbanColumn({ title, tasks, statusKey, onEditTask, onStartFocus }: KanbanColumnProps) {
  const { t } = useLanguage();

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case "todo": return "border-blue-500";
      case "inprogress": return "border-yellow-500";
      case "done": return "border-green-500";
      default: return "border-gray-300";
    }
  };

  return (
    <Card 
      className={cn(
        "h-full flex flex-col border-t-4 transition-colors duration-200", 
        getStatusColor(statusKey)
      )}
    >
      <CardHeader className="py-3 px-4 border-b">
        <CardTitle className="text-base font-semibold font-headline flex justify-between items-center">
          {title}
          <span className="text-xs font-normal bg-muted text-muted-foreground rounded-full px-2 py-0.5">
            {tasks.length} {t('kanbanTasksCount', 'tasks')}
          </span>
        </CardTitle>
      </CardHeader>
      <ScrollArea className="flex-grow">
        <CardContent className="p-3 space-y-3 h-full">
          {tasks.length === 0 ? (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground italic">
              {t('kanbanEmptyColumn', 'No tasks here')}
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard key={task.id} task={task} onEdit={onEditTask} onStartFocus={onStartFocus} />
            ))
          )}
        </CardContent>
        <ScrollBar orientation="vertical" />
      </ScrollArea>
    </Card>
  );
}
