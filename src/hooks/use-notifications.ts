
"use client";

import { useCallback } from 'react';
import { useToast } from './use-toast';
import { useLanguage } from '@/contexts/language-context';

export function useNotifications() {
  const { toast } = useToast();
  const { t } = useLanguage();

  const isPermissionGranted = useCallback(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast({
        variant: "destructive",
        title: t('notificationsNotSupportedTitle', "Notifications Not Supported"),
        description: t('notificationsNotSupportedDesc', "Your browser does not support desktop notifications."),
      });
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }
    
    if (Notification.permission === 'denied') {
        toast({
            variant: "destructive",
            title: t('notificationsDeniedTitle', "Notifications Blocked"),
            description: t('notificationsDeniedDesc', "You have blocked notifications. Please enable them in your browser settings to receive reminders."),
        });
        return false;
    }
    
    // Permission is 'default', so we can ask.
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      toast({
        title: t('notificationsEnabledTitle', "Notifications Enabled"),
        description: t('notificationsEnabledDesc', "You will now receive reminders for your tasks."),
      });
      return true;
    } else {
      toast({
        variant: "destructive",
        title: t('notificationsDeniedTitle', "Notifications Blocked"),
        description: t('notificationsDeniedDesc', "You have blocked notifications. Please enable them in your browser settings to receive reminders."),
      });
      return false;
    }
  }, [t, toast]);

  return { requestNotificationPermission, isPermissionGranted };
}
