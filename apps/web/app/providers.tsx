'use client';

import { useEffect, type ReactNode } from 'react';
import { LanguageProvider } from '@/lib/i18n';
import { ThemeProvider } from '@/components/theme-provider';

/** App-wide client providers + PWA service-worker registration (prod only). */
export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (
      typeof navigator !== 'undefined'
      && 'serviceWorker' in navigator
      && process.env.NODE_ENV === 'production'
    ) {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* offline support optional */ });
    }
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>{children}</LanguageProvider>
    </ThemeProvider>
  );
}
