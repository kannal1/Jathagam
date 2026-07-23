'use client';

import { Languages } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { Button } from '@/components/ui/button';

export function LanguageToggle() {
  const { lang, setLang, t } = useLanguage();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
      aria-label={t('lang.toggle')}
      title={t('lang.toggle')}
      className="gap-1.5"
    >
      <Languages className="size-4" />
      <span className="font-semibold">{lang === 'ta' ? 'EN' : 'தமிழ்'}</span>
    </Button>
  );
}
