
"use client";

import { useEffect } from 'react';
import { useTasks } from '@/contexts/task-context';
import { useLanguage } from '@/contexts/language-context';
import { parseISO, subMinutes, setHours, setMinutes, setSeconds, setMilliseconds } from 'date-fns';
import { interpolate } from '@/lib/utils';
import { useNotifications } from '@/hooks/use-notifications';

export function BrowserNotificationManager() {
  const { tasks } = useTasks();
  const { t } = useLanguage();
  const { isPermissionGranted } = useNotifications();

  useEffect(() => {
    const checkAndScheduleNotifications = () => {
      if (!isPermissionGranted()) {
        console.log("[NotificationManager] Permission not granted. Skipping.");
        return;
      }
      
      const now = new Date();

      tasks.forEach(task => {
        if (task.completed || !task.dueDate || task.reminderOffset === null || task.reminderOffset === undefined) {
          return;
        }

        try {
          let baseDate = parseISO(task.dueDate);

          if (task.startTime) {
            const timeParts = task.startTime.split(':');
            const hours = parseInt(timeParts[0], 10);
            const minutes = parseInt(timeParts[1], 10);
            if (!isNaN(hours) && !isNaN(minutes)) {
              baseDate = setHours(setMinutes(setSeconds(setMilliseconds(baseDate, 0), 0), minutes), hours);
            }
          }
          
          const reminderTime = subMinutes(baseDate, task.reminderOffset);

          if (reminderTime > now) {
            const delay = reminderTime.getTime() - now.getTime();
            
            const existingTimeoutId = sessionStorage.getItem(`notif_timeout_${task.id}`);
            if (existingTimeoutId) {
                clearTimeout(Number(existingTimeoutId));
            }

            console.log(`[NotificationManager] Scheduling notification for '${task.title}' at ${reminderTime.toString()}`);
            const timeoutId = setTimeout(() => {
              console.log(`[NotificationManager] TRIGGERING notification for: ${task.title}`);
              const notificationTitle = t('taskReminderNotificationTitle', "Task Reminder");
              const notificationBody = interpolate(t('taskReminderNotificationBody', 'Your task "{{taskTitle}}" is due soon.'), { taskTitle: task.title });
              
              new Notification(notificationTitle, {
                body: notificationBody,
                icon: '/icons/icon-192x192.png', // Correct icon path
              });
              sessionStorage.removeItem(`notif_timeout_${task.id}`);
            }, delay);
            
            sessionStorage.setItem(`notif_timeout_${task.id}`, String(timeoutId));
          }
        } catch (e) {
            console.error(`[NotificationManager] Failed to process reminder for task "${task.title}" (ID: ${task.id}). Error:`, e);
        }
      });
    };

    const intervalId = setInterval(checkAndScheduleNotifications, 60 * 1000); 

    checkAndScheduleNotifications();
    
    return () => clearInterval(intervalId);
  }, [tasks, t, isPermissionGranted]);

  return null;
}
