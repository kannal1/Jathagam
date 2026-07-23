'use client';

/** Timeline tab body: toggles between the year-wise and date-wise views. */
import { useState } from 'react';
import { CalendarDays, CalendarRange } from 'lucide-react';
import type { DateTimelineEntry, YearForecast } from '@jothidam/prediction-engine';
import { useLanguage } from '@/lib/i18n';
import { LifeTimeline } from '@/components/life-timeline';
import { DateWiseTimeline } from '@/components/date-timeline';
import { cn } from '@/lib/utils';

export function TimelineTab({
  timeline, dateTimeline, currentAge,
}: {
  timeline: YearForecast[];
  dateTimeline: DateTimelineEntry[] | undefined;
  currentAge: number;
}) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'date' | 'year'>('date');
  const hasDates = (dateTimeline?.length ?? 0) > 0;

  return (
    <div className="space-y-4">
      {hasDates && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setMode('date')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              mode === 'date' ? 'border-gold bg-gold/15 text-gold' : 'border-border text-muted-foreground hover:text-foreground',
            )}
          >
            <CalendarRange className="size-3.5" /> {t('timeline.viewDate')}
          </button>
          <button
            type="button"
            onClick={() => setMode('year')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              mode === 'year' ? 'border-gold bg-gold/15 text-gold' : 'border-border text-muted-foreground hover:text-foreground',
            )}
          >
            <CalendarDays className="size-3.5" /> {t('timeline.viewYear')}
          </button>
        </div>
      )}
      {mode === 'date' && hasDates
        ? <DateWiseTimeline entries={dateTimeline!} />
        : <LifeTimeline timeline={timeline} currentAge={currentAge} />}
    </div>
  );
}
