'use client';

/**
 * Whole-life (birth → age 120) forecast view.
 * Renders the prediction engine's YearForecast[]:
 *  - a clickable tone strip spanning all years (colour = polarity),
 *  - age-band filter chips,
 *  - compact expandable rows: age · year · dasa/bhukti · tone bar,
 *    expanding to per-domain notes, highlights and cautions.
 * Pure presentation — every value comes from the computed timeline.
 */
import { useMemo, useRef, useState } from 'react';
import { CalendarRange, ChevronRight } from 'lucide-react';
import type { YearEventKind, YearForecast } from '@jothidam/prediction-engine';
import { useLanguage } from '@/lib/i18n';
import { DOMAIN_LABELS, PLANET_FULL } from '@/lib/planet-labels';
import { cn } from '@/lib/utils';

const BANDS: [number, number][] = [[0, 20], [20, 40], [40, 60], [60, 80], [80, 100], [100, 120]];

/** Dot colour per event kind. */
const KIND_DOT: Record<YearEventKind, string> = {
  marriage: 'bg-pink-400', children: 'bg-emerald-400', career: 'bg-sky-400',
  finance: 'bg-emerald-400', property: 'bg-amber-400', foreign: 'bg-violet-400',
  education: 'bg-sky-400', health: 'bg-red-400', caution: 'bg-red-400',
  family: 'bg-slate-400', spiritual: 'bg-violet-400', transit: 'bg-gold',
  period: 'bg-gold',
};

const KIND_LABELS: Record<YearEventKind, { en: string; ta: string }> = {
  marriage: { en: 'Marriage', ta: 'திருமணம்' },
  children: { en: 'Children', ta: 'குழந்தை' },
  career: { en: 'Career', ta: 'தொழில்' },
  finance: { en: 'Finance', ta: 'நிதி' },
  property: { en: 'Property', ta: 'சொத்து' },
  foreign: { en: 'Foreign', ta: 'வெளிநாடு' },
  education: { en: 'Education', ta: 'கல்வி' },
  health: { en: 'Health', ta: 'உடல்நலம்' },
  caution: { en: 'Caution', ta: 'எச்சரிக்கை' },
  family: { en: 'Family', ta: 'குடும்பம்' },
  spiritual: { en: 'Spiritual', ta: 'ஆன்மிகம்' },
  transit: { en: 'Transit', ta: 'கோசாரம்' },
  period: { en: 'Period', ta: 'காலம்' },
};

function fmtShort(iso: string, lang: 'en' | 'ta'): string {
  return new Date(iso).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-GB', {
    month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

function toneColor(polarity: string): string {
  return polarity === 'favourable'
    ? 'bg-emerald-500'
    : polarity === 'challenging' ? 'bg-red-500' : 'bg-amber-500';
}

function toneText(polarity: string): string {
  return polarity === 'favourable'
    ? 'text-emerald-400'
    : polarity === 'challenging' ? 'text-red-400' : 'text-amber-400';
}

export function LifeTimeline({ timeline, currentAge }: { timeline: YearForecast[]; currentAge: number }) {
  const { t, lang } = useLanguage();
  const [band, setBand] = useState<[number, number] | null>(
    BANDS.find(([lo, hi]) => currentAge >= lo && currentAge < hi) ?? null,
  );
  const [open, setOpen] = useState<number | null>(
    timeline.find((y) => y.age === Math.floor(currentAge))?.age ?? null,
  );
  const listRef = useRef<HTMLDivElement>(null);

  const visible = useMemo(
    () => (band ? timeline.filter((y) => y.age >= band[0] && y.age < band[1]) : timeline),
    [timeline, band],
  );

  const pf = (id: string) => PLANET_FULL[id]?.[lang] ?? id;

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-muted-foreground">{t('timeline.intro')}</p>

      {/* Whole-life tone strip: one sliver per year, click to jump */}
      <div>
        <div className="flex h-10 w-full items-end gap-px overflow-hidden rounded-md border border-border/60 bg-card/40 p-1">
          {timeline.map((y) => (
            <button
              key={y.age}
              type="button"
              title={`${t('timeline.age')} ${y.age} · ${y.year} · ${y.tone}/100`}
              onClick={() => {
                const b = BANDS.find(([lo, hi]) => y.age >= lo && y.age < hi) ?? null;
                setBand(b);
                setOpen(y.age);
                setTimeout(() => {
                  listRef.current?.querySelector(`[data-age="${y.age}"]`)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 60);
              }}
              className={cn(
                'min-w-0 flex-1 rounded-[1px] opacity-80 transition-opacity hover:opacity-100',
                toneColor(y.polarity),
                y.age === Math.floor(currentAge) && 'ring-2 ring-gold',
              )}
              style={{ height: `${Math.max(15, y.tone)}%` }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[0.6rem] text-muted-foreground">
          <span>0</span><span>20</span><span>40</span><span>60</span><span>80</span><span>100</span><span>120</span>
        </div>
      </div>

      {/* Legend + band filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setBand(null)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs transition-colors',
              band === null ? 'border-gold bg-gold/15 text-gold' : 'border-border text-muted-foreground hover:text-foreground',
            )}
          >
            {t('timeline.all')}
          </button>
          {BANDS.map(([lo, hi]) => (
            <button
              key={lo}
              type="button"
              onClick={() => setBand([lo, hi])}
              className={cn(
                'rounded-full border px-3 py-1 text-xs transition-colors',
                band && band[0] === lo ? 'border-gold bg-gold/15 text-gold' : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              {lo}–{hi}
            </button>
          ))}
        </div>
        <div className="flex gap-3 text-[0.65rem] text-muted-foreground">
          <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-emerald-500" />{t('timeline.favourable')}</span>
          <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-amber-500" />{t('timeline.mixed')}</span>
          <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-red-500" />{t('timeline.challenging')}</span>
        </div>
      </div>

      {/* Year rows */}
      <div ref={listRef} className="space-y-1.5">
        {visible.map((y) => {
          const isNow = y.age === Math.floor(currentAge);
          const isOpen = open === y.age;
          const domains = Object.entries(y.domains);
          return (
            <div
              key={y.age}
              data-age={y.age}
              className={cn(
                'rounded-lg border transition-colors',
                isNow ? 'border-gold bg-gold/10' : 'border-border/60 bg-card/40',
              )}
            >
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : y.age)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm sm:gap-3"
              >
                <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-90')} />
                <span className="w-12 shrink-0 font-semibold">{y.age}</span>
                <span className="w-14 shrink-0 text-xs text-muted-foreground">{y.year}</span>
                <span className="min-w-0 flex-1 truncate text-xs sm:text-sm">
                  {pf(y.mahadasa)} / {pf(y.bhukti)}
                </span>
                <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-border/50 sm:block">
                  <span className={cn('block h-full rounded-full', toneColor(y.polarity))} style={{ width: `${y.tone}%` }} />
                </span>
                <span className={cn('w-12 shrink-0 text-right text-xs font-semibold', toneText(y.polarity))}>
                  {y.tone}
                </span>
                {isNow && (
                  <span className="shrink-0 rounded-full bg-gold/20 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-gold">
                    {t('timeline.now')}
                  </span>
                )}
              </button>

              {isOpen && (
                <div className="space-y-3 border-t border-border/50 px-4 py-3 text-sm">
                  {/* What happens this year — concrete cited events */}
                  {y.events.filter((e) => e.kind !== 'period').length > 0 && (
                    <ul className="space-y-2">
                      {y.events.filter((e) => e.kind !== 'period').map((e, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', KIND_DOT[e.kind])} />
                          <span className="min-w-0">
                            <span className="mr-1.5 rounded bg-accent/50 px-1.5 py-0.5 align-middle text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
                              {KIND_LABELS[e.kind][lang]}
                            </span>
                            <span className="text-sm leading-relaxed">{e.text[lang]}</span>
                            <span className="block text-[0.65rem] text-muted-foreground/70">— {e.basis}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Exact in-year schedule: antara sub-periods & dasa changes */}
                  {y.events.some((e) => e.kind === 'period') && (
                    <div className="rounded-md border border-border/50 bg-background/30 p-2.5">
                      <div className="mb-1.5 flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-gold">
                        <CalendarRange className="size-3.5" />
                        {lang === 'ta' ? 'இவ்வாண்டின் உட்காலங்கள்' : 'Schedule within this year'}
                      </div>
                      <ul className="space-y-1">
                        {y.events.filter((e) => e.kind === 'period').map((e, i) => (
                          <li key={i} className="flex flex-wrap items-baseline gap-x-2 text-xs">
                            {e.fromIso && (
                              <span className="shrink-0 font-mono text-[0.65rem] text-gold/90">
                                {fmtShort(e.fromIso, lang)}{e.toIso ? ` – ${fmtShort(e.toIso, lang)}` : ''}
                              </span>
                            )}
                            <span className="text-muted-foreground">{e.text[lang]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {domains.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {domains.map(([d, info]) => (
                        <div key={d} className="rounded-md border border-border/50 bg-background/30 p-2.5">
                          <div className="flex items-center justify-between">
                            <b className="text-xs">{DOMAIN_LABELS[d]?.[lang] ?? d}</b>
                            <span className={cn('text-xs font-semibold',
                              info.score >= 60 ? 'text-emerald-400' : info.score <= 38 ? 'text-red-400' : 'text-amber-400')}>
                              {info.score}/100
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{info.note}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {y.highlights.length > 0 && (
                    <p className="text-xs">
                      <b className="text-emerald-400">{t('timeline.highlights')}:</b>{' '}
                      <span className="text-muted-foreground">{y.highlights.join(' · ')}</span>
                    </p>
                  )}
                  {y.cautions.length > 0 && (
                    <p className="text-xs">
                      <b className="text-red-400">{t('timeline.cautions')}:</b>{' '}
                      <span className="text-muted-foreground">{y.cautions.join(' · ')}</span>
                    </p>
                  )}
                  {domains.length === 0 && y.highlights.length === 0 && y.cautions.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      {lang === 'ta'
                        ? `${pf(y.bhukti)} புத்தி — குறிப்பிட்ட துறை தூண்டுதல் இல்லாத அமைதியான ஆண்டு (நிலை ${y.tone}/100).`
                        : `${pf(y.bhukti)} bhukti — a quieter year with no strong domain activation (tone ${y.tone}/100).`}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
