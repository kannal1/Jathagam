'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DasaView {
  lord: string;
  label: string;
  startIso: string;
  endIso: string;
  current: boolean;
}

function fmt(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
}

export function DasaTimeline({ periods }: { periods: DasaView[] }) {
  const currentIdx = periods.findIndex((p) => p.current);
  const [expanded, setExpanded] = useState<number | null>(currentIdx >= 0 ? currentIdx : null);
  const span0 = periods.length ? new Date(periods[0].startIso).getTime() : 0;
  const spanEnd = periods.length ? new Date(periods[periods.length - 1].endIso).getTime() : 1;
  const total = spanEnd - span0 || 1;

  return (
    <div className="space-y-2">
      {periods.map((p, i) => {
        const start = new Date(p.startIso).getTime();
        const end = new Date(p.endIso).getTime();
        const widthPct = ((end - start) / total) * 100;
        const isOpen = expanded === i;
        return (
          <div
            key={i}
            className={cn(
              'rounded-lg border p-3 transition-colors',
              p.current ? 'border-gold bg-gold/10' : 'border-border/60 bg-card/40',
            )}
          >
            <button
              type="button"
              onClick={() => setExpanded(isOpen ? null : i)}
              className="flex w-full items-center gap-3 text-left"
            >
              <ChevronRight className={cn('size-4 shrink-0 transition-transform', isOpen && 'rotate-90')} />
              <span className="w-40 shrink-0 font-medium">{p.label}</span>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {fmt(p.startIso)} – {fmt(p.endIso)}
              </span>
              {p.current && (
                <span className="ml-auto rounded-full bg-gold/20 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-gold">
                  now
                </span>
              )}
            </button>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/50">
              <div className="h-full rounded-full bg-gold/60" style={{ width: `${Math.max(2, widthPct)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
