'use client';

/**
 * All 12 bhavas with their maraka / badhaka roles:
 *  - summary card: marakadhipatis (lords of 2 & 7), secondary marakas,
 *    badhaka sthana by lagna quality and the badhakadhipati;
 *  - a card per house: rasi, lord (role chips), occupants, strength meter,
 *    significations — every flag straight from the computed report.
 */
import { ShieldAlert, Skull } from 'lucide-react';
import type { FullHoroscope } from '@jothidam/astro-engine';
import { useLanguage } from '@/lib/i18n';
import { PLANET_FULL, PLANET_SHORT } from '@/lib/planet-labels';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Loc = { en: string; ta: string };

function planetName(id: string, lang: 'en' | 'ta'): string {
  return PLANET_FULL[id]?.[lang] ?? PLANET_SHORT[id]?.[lang] ?? id;
}

export function BhavaPanel({ houses }: { houses: FullHoroscope['houses'] }) {
  const { t, lang } = useLanguage();
  const pick = (n: Loc) => (lang === 'ta' ? n.ta : n.en);
  const mb = houses.marakaBadhaka;
  const wholeSign = houses.wholeSign.value;

  return (
    <div className="space-y-6">
      {/* Summary: who the maraka / badhaka lords are for this lagna */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Skull className="size-5 text-red-400" /> {t('bhava.summary')}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{t('bhava.marakaLord')}</div>
            <div className="mt-1 space-y-0.5 font-medium">
              {mb.marakaLords.map((m) => (
                <div key={m.planet}>
                  {pick(m.name)}
                  <span className="ml-1 text-xs text-muted-foreground">
                    ({lang === 'ta' ? `${m.rulesHouses.join(', ')}ஆம் வீடு` : `rules ${m.rulesHouses.join(' & ')}`})
                  </span>
                  {m.neutralized && (
                    <span
                      className="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[0.6rem] font-semibold text-emerald-400"
                      title={m.neutralizedReasons.join('; ')}
                    >
                      {t('bhava.neutralized')}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{t('bhava.badhakaLord')}</div>
            <div className="mt-1 font-medium">
              {pick(mb.badhakaLord.name)}
              <span className="ml-1 text-xs text-muted-foreground">
                ({lang === 'ta' ? `${mb.badhakaSthana}ஆம் வீடு — ${mb.lagnaQuality === 'chara' ? 'சர' : mb.lagnaQuality === 'sthira' ? 'ஸ்திர' : 'உபய'} லக்னம்` : `house ${mb.badhakaSthana} — ${mb.lagnaQuality} lagna`})
              </span>
              {mb.badhakaLord.neutralized && (
                <span
                  className="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[0.6rem] font-semibold text-emerald-400"
                  title={mb.badhakaLord.neutralizedReasons.join('; ')}
                >
                  {t('bhava.neutralized')}
                </span>
              )}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{t('bhava.secondaryMaraka')}</div>
            <div className="mt-1 font-medium">
              {mb.marakaOccupants.length === 0
                ? <span className="text-muted-foreground">{t('bhava.none')}</span>
                : mb.marakaOccupants.map((m) => `${pick(m.name)} (${m.house})`).join(', ')}
            </div>
          </div>
          <p className="sm:col-span-3 rounded-md bg-accent/30 p-3 text-xs leading-relaxed text-muted-foreground">
            {mb.explanation.meaning}
          </p>
        </CardContent>
      </Card>

      {/* All 12 bhavas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mb.perHouse.map((row) => {
          const ws = wholeSign[row.house - 1];
          const strength = houses.strengths[row.house - 1]?.value;
          const flagged = row.isMarakaSthana || row.isBadhakaSthana;
          return (
            <Card
              key={row.house}
              className={cn('relative overflow-hidden', flagged && 'border-red-400/40')}
            >
              <CardContent className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-muted-foreground">
                      {lang === 'ta' ? `${row.house}ஆம் வீடு` : `House ${row.house}`} · {pick(row.rasiName)}
                    </div>
                    <div className="font-semibold">{pick(row.bhavaName)}</div>
                  </div>
                  <span className="text-2xl font-bold text-gold/40">{row.house}</span>
                </div>

                {/* sthana badges */}
                {(row.isMarakaSthana || row.isBadhakaSthana) && (
                  <div className="flex flex-wrap gap-1.5">
                    {row.isMarakaSthana && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[0.65rem] font-semibold text-red-400">
                        <Skull className="size-3" /> {t('bhava.marakaSthana')}
                      </span>
                    )}
                    {row.isBadhakaSthana && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-400">
                        <ShieldAlert className="size-3" /> {t('bhava.badhakaSthana')}
                      </span>
                    )}
                  </div>
                )}

                {/* lord with role chips */}
                <div className="text-sm">
                  <span className="text-xs text-muted-foreground">{t('bhava.lord')}: </span>
                  <b>{planetName(row.lord, lang)}</b>
                  {row.lordIsMaraka && (
                    <span className="ml-1.5 rounded bg-red-500/15 px-1.5 py-0.5 text-[0.6rem] font-semibold text-red-400">
                      {t('bhava.marakaLord')}
                    </span>
                  )}
                  {row.lordIsBadhaka && (
                    <span className="ml-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[0.6rem] font-semibold text-amber-400">
                      {t('bhava.badhakaLord')}
                    </span>
                  )}
                </div>

                {/* occupants */}
                <div className="text-sm">
                  <span className="text-xs text-muted-foreground">{t('bhava.occupants')}: </span>
                  {row.occupants.length === 0
                    ? <span className="text-muted-foreground">—</span>
                    : row.occupants.map((id) => planetName(id, lang)).join(', ')}
                </div>

                {/* strength meter */}
                {strength && (
                  <div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{t('bhava.strength')}</span>
                      <span className={cn('font-semibold',
                        strength.score >= 60 ? 'text-emerald-400' : strength.score < 42 ? 'text-red-400' : 'text-amber-400')}>
                        {strength.score}/100
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border/50">
                      <div
                        className={cn('h-full rounded-full',
                          strength.score >= 60 ? 'bg-emerald-500' : strength.score < 42 ? 'bg-red-500' : 'bg-amber-500')}
                        style={{ width: `${strength.score}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* significations */}
                {ws && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {ws.significations.slice(0, 4).map((s) => pick(s)).join(' · ')}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
