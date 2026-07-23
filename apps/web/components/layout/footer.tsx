'use client';

import { useLanguage } from '@/lib/i18n';

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="no-print border-t border-border/60 bg-background/60">
      <div className="container flex flex-col gap-2 py-8 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground/80">{t('footer.tagline')}</p>
        <p className="mx-auto max-w-2xl text-xs leading-relaxed">{t('footer.disclaimer')}</p>
        <p className="text-xs text-muted-foreground/70">{t('footer.madeWith')}</p>
      </div>
    </footer>
  );
}
