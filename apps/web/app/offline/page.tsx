'use client';

import { WifiOff } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { Button } from '@/components/ui/button';

export default function OfflinePage() {
  const { t } = useLanguage();
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <WifiOff className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-semibold">{t('offline.title')}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{t('offline.message')}</p>
      <Button variant="outline" onClick={() => window.location.reload()}>{t('offline.retry')}</Button>
    </div>
  );
}
