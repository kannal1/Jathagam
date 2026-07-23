'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { ThemeToggle } from './theme-toggle';
import { LanguageToggle } from './language-toggle';

export function Header() {
  const { t, lang } = useLanguage();
  return (
    <header className="no-print sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full border border-gold/50 text-gold">
            <Sparkles className="size-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-lg font-semibold tracking-wide text-gold">
              {lang === 'ta' ? t('app.nameNative') : t('app.name')}
            </span>
            <span className="text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground">
              {lang === 'ta' ? 'Jothidam' : 'ஜோதிடம்'}
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link
            href="/#features"
            className="hidden px-3 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline"
          >
            {t('nav.features')}
          </Link>
          <Link
            href="/"
            className="hidden px-3 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline"
          >
            {t('nav.newChart')}
          </Link>
          <LanguageToggle />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
