
"use client";

import React, { useState, useMemo } from "react"; // Added useMemo
import type { Task } from "@/types";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, parseISO, isSameDay } from "date-fns";
import { PriorityBadge } from "../tasks/priority-badge";
import { cn } from "@/lib/utils";

interface MonthlyCalendarProps {
  tasks: Task[];
  onDateSelect?: (date: Date) => void;
  onTaskClick?: (task: Task) => void;
}

export function MonthlyCalendar({ tasks, onDateSelect, onTaskClick }: MonthlyCalendarProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const tasksByDate = useMemo(() => { // Wrapped in useMemo
    return tasks.reduce((acc, task) => {
      if (task.dueDate) {
        const dateStr = format(parseISO(task.dueDate), "yyyy-MM-dd");
        if (!acc[dateStr]) {
          acc[dateStr] = [];
        }
        acc[dateStr].push(task);
      }
      return acc;
    }, {} as Record<string, Task[]>);
  }, [tasks]); // Dependency array includes tasks

  const DayWithTasks = ({ date, displayMonth }: { date: Date; displayMonth: Date }) => {
    const dateStr = format(date, "yyyy-MM-dd");
    const dayTasks = tasksByDate[dateStr] || [];
    
    const isSelected = selectedDate && isSameDay(date, selectedDate);
    const isToday = isSameDay(date, new Date());

    const cellBaseClasses = "h-9 w-9 p-0 font-normal relative flex items-center justify-center";
    const cellStateClasses = cn(
        isSelected && "bg-primary text-primary-foreground rounded-md",
        !isSelected && isToday && "bg-accent text-accent-foreground rounded-md",
        !isSelected && !isToday && "hover:bg-accent hover:rounded-md"
    );

    if (dayTasks.length > 0) {
      return (
        <Popover>
          <PopoverTrigger asChild>
            <button className={cn(cellBaseClasses, cellStateClasses)}>
              {format(date, "d")}
              <div className="absolute bottom-1 start-1/2 transform ltr:-translate-x-1/2 rtl:translate-x-1/2 flex space-x-0.5">
                {dayTasks.slice(0,3).map(task => (
                  <div key={task.id} className={cn(
                    "h-1 w-1 rounded-full",
                    task.priority === "High" && "bg-red-500",
                    task.priority === "Medium" && "bg-yellow-500",
                    task.priority === "Low" && "bg-green-500",
                  )}></div>
                ))}
              </div>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80">
            <div className="space-y-2">
              <h4 className="font-medium leading-none">{format(date, "PPP")}</h4>
              <p className="text-sm text-muted-foreground">
                {dayTasks.length} task(s) due.
              </p>
              <ul className="space-y-1">
                {dayTasks.map(task => (
                  <li 
                    key={task.id} 
                    className={cn(
                        "text-sm p-1 rounded-md hover:bg-accent cursor-pointer flex justify-between items-center",
                        task.completed && "line-through text-muted-foreground"
                    )}
                    onClick={() => onTaskClick?.(task)}
                  >
                    <span>{task.title}</span>
                    <PriorityBadge priority={task.priority} className="text-xs px-1 py-0.5"/>
                  </li>
                ))}
              </ul>
            </div>
          </PopoverContent>
        </Popover>
      );
    }

    return (
        <button className={cn(cellBaseClasses, cellStateClasses)}>
           {format(date, "d")}
        </button>
    );
  };


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-xl">Monthly Calendar</CardTitle>
      </CardHeader>
      <CardContent className="flex justify-center">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            setSelectedDate(date);
            if (date && onDateSelect) {
              onDateSelect(date);
            }
          }}
          components={{
            Day: DayWithTasks,
          }}
          className="p-0"
        />
      </CardContent>
    </Card>
  );
}

