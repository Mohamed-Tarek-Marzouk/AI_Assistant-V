
"use client";

import { useState, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/language-context';
// import { db, disableNetwork, enableNetwork } from '@/lib/firebase';

const OFFLINE_TOAST_ID = "offline-status-toast";

export function OnlineStatusIndicator() {
  const { toast, dismiss } = useToast();
  const { t, isLoadingTranslations } = useLanguage();
  const [isOnline, setIsOnline] = useState(true); 
  const offlineToastRef = useRef<ReturnType<typeof toast> | null>(null);

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsOnline(navigator.onLine);
      // If starting offline, immediately disable network to prevent initial connection errors.
      // if (!navigator.onLine) {
      //   console.log("Initial state is offline. Disabling Firestore network.");
      //   disableNetwork(db).catch(err => console.error("Error disabling network on initial load:", err));
      // }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only on mount

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // console.log("Browser online. Enabling Firestore network.");
      // enableNetwork(db).catch(err => console.error("Error enabling network:", err));
      if (offlineToastRef.current) {
        offlineToastRef.current.dismiss();
        offlineToastRef.current = null;
      }
      if (!isLoadingTranslations) {
        toast({
          title: t('statusBackOnlineTitle', "Back Online"),
          description: t('statusBackOnlineDesc', "Your internet connection has been restored."),
          variant: "default",
        });
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      // console.log("Browser offline. Disabling Firestore network.");
      // disableNetwork(db).catch(err => console.error("Error disabling network:", err));
      if (!isLoadingTranslations) {
        dismiss(OFFLINE_TOAST_ID); 
        offlineToastRef.current = toast({
          id: OFFLINE_TOAST_ID,
          title: t('statusOfflineTitle', "You Are Offline"),
          description: t('statusOfflineDesc', "Your internet connection appears to be offline. Some features may be limited."),
          variant: "destructive",
          duration: Infinity,
        });
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial display of offline toast if starting offline
    if (!isOnline && !isLoadingTranslations && !offlineToastRef.current) {
       offlineToastRef.current = toast({
          id: OFFLINE_TOAST_ID,
          title: t('statusOfflineTitle', "You Are Offline"),
          description: t('statusOfflineDesc', "Your internet connection appears to be offline. Some features may be limited."),
          variant: "destructive",
          duration: Infinity,
        });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (offlineToastRef.current) {
        offlineToastRef.current.dismiss();
      }
    };
  }, [toast, t, isLoadingTranslations, dismiss, isOnline]);

  return null;
}
