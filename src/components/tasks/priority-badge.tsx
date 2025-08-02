import type { Priority } from "@/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PriorityBadgeProps {
  priority: Priority;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const priorityColors: Record<Priority, string> = {
    High: "bg-red-500 hover:bg-red-600",
    Medium: "bg-yellow-500 hover:bg-yellow-600",
    Low: "bg-green-500 hover:bg-green-600",
  };

  return (
    <Badge
      className={cn(
        "text-white", // Ensures text is readable on colored backgrounds
        priorityColors[priority],
        className
      )}
    >
      {priority}
    </Badge>
  );
}
