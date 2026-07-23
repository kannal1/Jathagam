'use client';

/**
 * Date-wise dasa timeline: the exact bhukti periods (start – end dates)
 * grouped under their mahadasa, each with tone, மாரகாதிபதி/பாதகாதிபதி chips,
 * cited notes, and the antara sub-periods with exact dates.
 */
import { useState } from 'react';
import { CalendarRange, ChevronRight } from 'lucide-react';
import type { DateTimelineEntry } from '@jothidam/prediction-engine';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type Loc = { en: string; ta: string };

function fmtDate(iso: string, lang: 'en' | 'ta'): string {
  return new Date(iso).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

function toneColor(tone: number): string {
  return tone >= 62 ? 'bg-emerald-500' : tone >= 42 ? 'bg-amber-500' : 'bg-red-500';
}
function toneText(tone: number): string {
  return tone >= 62 ? 'text-emerald-400' : tone >= 42 ? 'text-amber-400' : 'text-red-400';
}

function RoleChips({ maraka, badhaka, neutralized, lang }: {
  maraka: boolean; badhaka: boolean; neutralized?: boolean; lang: 'en' | 'ta';
}) {
  // நிவர்த்தி: a neutralized role lord (neecha / hidden in 6,8,12) gives good
  // results, so its chips render green with the reversal marker.
  const marakaCls = neutralized ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400';
  const badhakaCls = neutralized ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400';
  const suffix = neutralized ? (lang === 'ta' ? ' ✓நிவர்த்தி' : ' ✓neutralized') : '';
  return (
    <>
      {maraka && (
        <span className={`rounded px-1.5 py-0.5 text-[0.6rem] font-semibold ${marakaCls}`}>
          {(lang === 'ta' ? 'மாரகாதிபதி' : 'Maraka') + suffix}
        </span>
      )}
      {badhaka && (
        <span className={`rounded px-1.5 py-0.5 text-[0.6rem] font-semibold ${badhakaCls}`}>
          {(lang === 'ta' ? 'பாதகாதிபதி' : 'Badhaka') + suffix}
        </span>
      )}
    </>
  );
}

export function DateWiseTimeline({ entries }: { entries: DateTimelineEntry[] }) {
  const { t, lang } = useLanguage();
  const pick = (n: Loc) => (lang === 'ta' ? n.ta : n.en);
  const nowMs = Date.now();
  const currentIdx = entries.findIndex(
    (e) => new Date(e.startIso).getTime() <= nowMs && nowMs < new Date(e.endIso).getTime(),
  );
  const [open, setOpen] = useState<number | null>(currentIdx >= 0 ? currentIdx : null);
  const [openMaha, setOpenMaha] = useState<string | null>(
    currentIdx >= 0 ? `${entries[currentIdx].mahadasa}-${entries.findIndex((e) => e.mahadasa === entries[currentIdx].mahadasa)}` : null,
  );

  // Group consecutive entries by mahadasa run.
  const groups: { key: string; lordName: Loc; startIso: string; endIso: string; items: { e: DateTimelineEntry; idx: number }[] }[] = [];
  entries.forEach((e, idx) => {
    const last = groups[groups.length - 1];
    if (last && last.items[0].e.mahadasa === e.mahadasa && last.items[last.items.length - 1].idx === idx - 1) {
      last.items.push({ e, idx });
      last.endIso = e.endIso;
    } else {
      groups.push({ key: `${e.mahadasa}-${idx}`, lordName: e.mahadasaName, startIso: e.startIso, endIso: e.endIso, items: [{ e, idx }] });
    }
  });

  return (
    <div className="space-y-3">
      {groups.map((g) => {
        const isOpenMaha = openMaha === g.key || g.items.some(({ idx }) => idx === currentIdx);
        const containsNow = g.items.some(({ idx }) => idx === currentIdx);
        return (
          <div key={g.key} className={cn('rounded-xl border', containsNow ? 'border-gold/60' : 'border-border/60')}>
            {/* Mahadasa header */}
            <button
              type="button"
              onClick={() => setOpenMaha(openMaha === g.key ? null : g.key)}
              className="flex w-full flex-wrap items-center gap-2 px-4 py-3 text-left"
            >
              <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpenMaha && 'rotate-90')} />
              <b className="text-gold">{pick(g.lordName)} {lang === 'ta' ? 'மகாதசை' : 'Mahadasa'}</b>
              <span className="text-xs text-muted-foreground">
                {fmtDate(g.startIso, lang)} – {fmtDate(g.endIso, lang)}
              </span>
              {containsNow && (
                <span className="ml-auto rounded-full bg-gold/20 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-gold">
                  {t('timeline.now')}
                </span>
              )}
            </button>

            {/* Bhukti rows with exact dates */}
            {isOpenMaha && (
              <div className="space-y-1.5 border-t border-border/50 p-3">
                {g.items.map(({ e, idx }) => {
                  const isNow = idx === currentIdx;
                  const isOpen = open === idx;
                  return (
                    <div key={idx} className={cn('rounded-lg border', isNow ? 'border-gold bg-gold/10' : 'border-border/50 bg-card/40')}>
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? null : idx)}
                        className="flex w-full flex-wrap items-center gap-2 px-3 py-2 text-left text-sm"
                      >
                        <ChevronRight className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-90')} />
                        <span className="w-44 shrink-0 font-mono text-[0.7rem] text-muted-foreground">
                          {fmtDate(e.startIso, lang)} – {fmtDate(e.endIso, lang)}
                        </span>
                        <b className="min-w-24">{pick(e.bhuktiName)}</b>
                        <span className="text-[0.65rem] text-muted-foreground">
                          {t('timeline.age')} {e.ageAtStart.toFixed(1)}–{e.ageAtEnd.toFixed(1)}
                        </span>
                        <RoleChips maraka={e.marakaLord} badhaka={e.badhakaLord} neutralized={e.roleNeutralized} lang={lang} />
                        <span className="ml-auto hidden h-1.5 w-20 overflow-hidden rounded-full bg-border/50 sm:block">
                          <span className={cn('block h-full rounded-full', toneColor(e.tone))} style={{ width: `${e.tone}%` }} />
                        </span>
                        <span className={cn('w-8 shrink-0 text-right text-xs font-semibold', toneText(e.tone))}>{e.tone}</span>
                        {isNow && (
                          <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[0.6rem] font-semibold uppercase text-gold">
                            {t('timeline.now')}
                          </span>
                        )}
                      </button>

                      {isOpen && (
                        <div className="space-y-3 border-t border-border/40 px-4 py-3">
                          <p className="text-sm font-medium text-gold">{pick(e.headline)}</p>

                          {/* Exact tone arithmetic from the school's rules */}
                          {e.calc && e.calc.length > 0 && (
                            <div className="rounded-md border border-border/50 bg-background/30 p-2.5">
                              <div className="mb-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-gold">
                                {lang === 'ta' ? 'கணக்கீடு (விதிகளின் பங்கு)' : 'Calculation (rule contributions)'}
                              </div>
                              <table className="w-full text-xs">
                                <tbody>
                                  {e.calc.map((c, i) => (
                                    <tr key={i} className="border-b border-border/30 last:border-0">
                                      <td className="py-1 pr-2 text-muted-foreground">{pick(c.label)}</td>
                                      <td className={cn('py-1 text-right font-mono font-semibold',
                                        c.points > 0 ? 'text-emerald-400' : c.points < 0 ? 'text-red-400' : 'text-muted-foreground')}>
                                        {c.points > 0 ? '+' : ''}{c.points.toFixed(1)}
                                      </td>
                                    </tr>
                                  ))}
                                  <tr>
                                    <td className="py-1 pr-2 font-semibold">{lang === 'ta' ? 'மொத்தம் (ஆண்டு நிலை)' : 'Total (tone)'}</td>
                                    <td className={cn('py-1 text-right font-mono font-bold', toneText(e.tone))}>{e.tone}</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          )}
                          <ul className="space-y-1.5">
                            {e.notes.map((n, i) => (
                              <li key={i} className="text-xs leading-relaxed">
                                {pick(n.text)}
                                <span className="block text-[0.65rem] text-muted-foreground/70">— {n.basis}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="rounded-md border border-border/50 bg-background/30 p-2.5">
                            <div className="mb-1.5 flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-gold">
                              <CalendarRange className="size-3.5" /> {t('timeline.antaras')}
                            </div>
                            <ul className="space-y-1">
                              {e.antaras.map((a, i) => (
                                <li key={i} className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="w-44 shrink-0 font-mono text-[0.65rem] text-gold/90">
                                    {fmtDate(a.startIso, lang)} – {fmtDate(a.endIso, lang)}
                                  </span>
                                  <span>{pick(a.lordName)}</span>
                                  <RoleChips maraka={a.maraka} badhaka={a.badhaka} neutralized={a.neutralized} lang={lang} />
                                  <span className={cn('ml-auto font-semibold', toneText(a.tone))}>{a.tone}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
