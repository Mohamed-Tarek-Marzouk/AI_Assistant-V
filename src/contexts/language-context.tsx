
"use client";

import type { Locale, Translations } from "@/types";
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

interface LanguageContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
  translations: Translations;
  isLoadingTranslations: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [translations, setTranslations] = useState<Translations>({});
  const [isLoadingTranslations, setIsLoadingTranslations] = useState(true);

  useEffect(() => {
    const storedLocale = localStorage.getItem("zenith-locale") as Locale | null;
    if (storedLocale) {
      setLocaleState(storedLocale);
    } else {
      // You might want to detect browser language here as a fallback
      setLocaleState("en");
    }
  }, []);

  useEffect(() => {
    const fetchTranslations = async () => {
      if (!locale) return;
      setIsLoadingTranslations(true);
      try {
        const response = await fetch(`/locales/${locale}.json`);
        if (!response.ok) {
          throw new Error(`Failed to fetch translations for ${locale}: ${response.statusText}`);
        }
        const data = await response.json();
        setTranslations(data);
      } catch (error) {
        console.error("Failed to load translations:", error);
        setTranslations({}); // Fallback to empty, t function will use keys
      } finally {
        setIsLoadingTranslations(false);
      }
    };

    fetchTranslations();
  }, [locale]);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem("zenith-locale", newLocale);
  };

  const t = useCallback((key: string, fallback?: string): string => {
    return translations[key] || fallback || key;
  }, [translations]);

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t, translations, isLoadingTranslations }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
