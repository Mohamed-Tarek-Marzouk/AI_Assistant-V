
"use client";

import { useEffect } from 'react';
import { useLanguage } from '@/contexts/language-context';

export function HtmlDirectionSetter() {
  const { locale, isLoadingTranslations } = useLanguage();

  useEffect(() => {
    if (!isLoadingTranslations) {
      document.documentElement.lang = locale;
      document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    }
  }, [locale, isLoadingTranslations]);

  return null; // This component doesn't render anything
}
