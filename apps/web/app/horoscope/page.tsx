'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AlertTriangle, ArrowLeft, Loader2, Printer, Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { fetchHoroscope, type HoroscopeResponse } from '@/lib/horoscope-api';
import { planetShort, RASI_NAMES } from '@/lib/planet-labels';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SouthIndianChart } from '@/components/charts/south-indian-chart';
import { PlanetTable } from '@/components/charts/planet-table';
import { DasaTimeline, type DasaView } from '@/components/charts/dasa-timeline';
import { BhavaPanel } from '@/components/bhava-panel';
import { TimelineTab } from '@/components/timeline-tab';

type Lang = 'en' | 'ta';
type Loc = { en: string; ta: string };
const pick = (n: Loc, lang: Lang) => (lang === 'ta' ? n.ta : n.en);
const toDate = (x: unknown): Date => (x instanceof Date ? x : new Date(x as string));

function polarityColor(p: string): string {
  return p === 'favourable' ? 'text-emerald-400' : p === 'challenging' ? 'text-destructive' : 'text-amber-400';
}

function HoroscopeView() {
  const { t, lang } = useLanguage();
  const params = useSearchParams();
  const [data, setData] = useState<HoroscopeResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const birth = {
      year: Number(params.get('year')),
      month: Number(params.get('month')),
      day: Number(params.get('day')),
      hour: Number(params.get('hour')),
      minute: Number(params.get('minute')),
      place: {
        name: params.get('place') ?? undefined,
        latitude: Number(params.get('lat')),
        longitude: Number(params.get('lon')),
      },
    };
    if (!Number.isFinite(birth.year) || !Number.isFinite(birth.place.latitude)) {
      setError('Missing birth details.');
      return;
    }
    const ctrl = new AbortController();
    fetchHoroscope(birth, ctrl.signal).then(setData).catch((e) => {
      if (e.name !== 'AbortError') setError(e.message);
    });
    return () => ctrl.abort();
  }, [params]);

  if (error) {
    return (
      <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <AlertTriangle className="size-10 text-destructive" />
        <h1 className="text-xl font-semibold">{t('result.error')}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{error}</p>
        <Link href="/" className={buttonVariants({ variant: 'outline' })}><ArrowLeft className="size-4" />{t('result.back')}</Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <Loader2 className="size-10 animate-spin text-gold" />
        <p className="text-muted-foreground">{t('result.computing')}</p>
      </div>
    );
  }

  const { horoscope: h, predictions, marriage } = data;
  const name = params.get('name') || pick(h.birthDetails.moonRasi.name, lang);
  const rasiShort = RASI_NAMES.map((r) => pick(r, lang));

  // D1 occupants -> chart cells
  const d1Occupants: Record<number, { label: string; degree: string; retro: boolean }[]> = {};
  for (const row of h.planetTable) {
    (d1Occupants[row.rasi] ??= []).push({
      label: planetShort(row.id, lang),
      degree: row.degreeDms.replace(/'.*$/, "'"),
      retro: row.retrograde,
    });
  }

  // D9 occupants
  const d9 = h.vargas.value.charts.D9;
  const d9Occupants: Record<number, { label: string }[]> = {};
  for (const [id, place] of Object.entries(d9.planets)) {
    (d9Occupants[(place as { rasi: number }).rasi] ??= []).push({ label: planetShort(id, lang) });
  }

  // Dasa views
  const currentLord = h.dasa.current?.mahadasa.period.lord;
  const currentStart = h.dasa.current ? toDate(h.dasa.current.mahadasa.period.start).getTime() : -1;
  const dasaViews: DasaView[] = h.dasa.tree.mahadasas.map((m) => ({
    lord: m.lord,
    label: pick(m.lordName, lang),
    startIso: toDate(m.start).toISOString(),
    endIso: toDate(m.end).toISOString(),
    current: m.lord === currentLord && toDate(m.start).getTime() === currentStart,
  }));

  const presentDoshas = h.doshas.filter((d) => d.present);
  const currentAge = (Date.now() - toDate(h.time.utcDate).getTime()) / (365.25 * 86400000);

  return (
    <div className="container py-8">
      {/* header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gold">
            <Sparkles className="size-3.5" /> {t('app.name')}
          </div>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{name}</h1>
        </div>
        <div className="no-print flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="size-4" /> {t('result.print')}
          </Button>
          <Link href="/" className={buttonVariants({ variant: 'ghost', size: 'sm' })}><ArrowLeft className="size-4" />{t('result.back')}</Link>
        </div>
      </div>

      {/* quick facts */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: 'result.lagna', v: `${pick(h.birthDetails.lagna.name, lang)} ${h.birthDetails.lagna.degree}` },
          { k: 'result.moonSign', v: pick(h.birthDetails.moonRasi.name, lang) },
          { k: 'result.nakshatra', v: `${pick(h.birthDetails.janmaNakshatra.name, lang)} (${h.birthDetails.janmaNakshatra.pada})` },
          { k: 'result.ayanamsa', v: `${h.time.ayanamsaDegrees.toFixed(3)}°` },
        ].map((f) => (
          <Card key={f.k}><CardContent className="p-4">
            <div className="text-xs text-muted-foreground">{t(f.k as never)}</div>
            <div className="mt-1 font-semibold">{f.v}</div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">{t('result.tab.overview')}</TabsTrigger>
          <TabsTrigger value="charts">{t('result.tab.charts')}</TabsTrigger>
          <TabsTrigger value="bhavas">{t('result.tab.bhavas')}</TabsTrigger>
          <TabsTrigger value="dasa">{t('result.tab.dasa')}</TabsTrigger>
          <TabsTrigger value="predictions">{t('result.tab.predictions')}</TabsTrigger>
          <TabsTrigger value="timeline">{t('result.tab.timeline')}</TabsTrigger>
          <TabsTrigger value="yogadosha">{t('result.tab.yogadosha')}</TabsTrigger>
          <TabsTrigger value="remedies">{t('result.tab.remedies')}</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{t('result.rasiChart')}</CardTitle></CardHeader>
              <CardContent>
                <SouthIndianChart
                  ascendantRasi={h.chart.ascendant.rasi}
                  occupants={d1Occupants}
                  rasiLabels={rasiShort}
                  title={pick(h.birthDetails.lagna.name, lang)}
                  subtitle={t('result.lagna')}
                />
              </CardContent>
            </Card>
            <div className="space-y-6">
              <Card>
                <CardHeader><CardTitle>{t('result.currentDasa')}</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {h.dasa.current ? (
                    <>
                      <p><span className="text-muted-foreground">Mahadasa:</span> <b>{pick(h.dasa.current.mahadasa.period.lordName, lang)}</b></p>
                      <p><span className="text-muted-foreground">Bhukti:</span> <b>{pick(h.dasa.current.bhukti.period.lordName, lang)}</b></p>
                      <p><span className="text-muted-foreground">Antara:</span> <b>{pick(h.dasa.current.antara.period.lordName, lang)}</b></p>
                    </>
                  ) : <p className="text-muted-foreground">—</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>{t('result.lucky')}</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-sm">
                  <div><div className="text-xs text-muted-foreground">Number</div><div className="font-semibold">{h.lucky.numbers.map((n) => n.value).join(', ')}</div></div>
                  <div><div className="text-xs text-muted-foreground">Day</div><div className="font-semibold">{pick(h.lucky.day.value, lang)}</div></div>
                  <div><div className="text-xs text-muted-foreground">Color</div><div className="font-semibold">{h.lucky.colors.map((c) => pick(c.value, lang)).join(', ')}</div></div>
                  <div><div className="text-xs text-muted-foreground">Direction</div><div className="font-semibold">{h.lucky.directions.map((d) => pick(d.value, lang)).join(', ')}</div></div>
                </CardContent>
              </Card>
            </div>
          </div>
          <p className="mt-4 rounded-lg border border-border/60 bg-card/40 p-4 text-xs leading-relaxed text-muted-foreground">
            <b className="text-foreground">{t('result.howComputed')}:</b> {h.explanation.method}
          </p>
        </TabsContent>

        {/* CHARTS */}
        <TabsContent value="charts">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{t('result.rasiChart')}</CardTitle></CardHeader>
              <CardContent>
                <SouthIndianChart ascendantRasi={h.chart.ascendant.rasi} occupants={d1Occupants} rasiLabels={rasiShort} title="D1" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>{t('result.navamsaChart')}</CardTitle></CardHeader>
              <CardContent>
                <SouthIndianChart ascendantRasi={d9.ascendant.rasi} occupants={d9Occupants} rasiLabels={rasiShort} title="D9" />
              </CardContent>
            </Card>
          </div>
          <Card className="mt-6">
            <CardHeader><CardTitle>{t('result.planetTable')}</CardTitle></CardHeader>
            <CardContent>
              <PlanetTable rows={h.planetTable.map((p) => ({
                label: pick(p.name, lang), sign: pick(p.rasiName, lang), degree: p.degreeDms,
                nakshatra: pick(p.nakshatra, lang), pada: p.pada, retro: p.retrograde,
              }))} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* BHAVAS — all 12 houses with maraka/badhaka roles */}
        <TabsContent value="bhavas">
          <BhavaPanel houses={h.houses} />
        </TabsContent>

        {/* DASA */}
        <TabsContent value="dasa">
          <Card>
            <CardHeader><CardTitle>{t('result.dasa')}</CardTitle></CardHeader>
            <CardContent><DasaTimeline periods={dasaViews} /></CardContent>
          </Card>
        </TabsContent>

        {/* PREDICTIONS */}
        <TabsContent value="predictions">
          <div className="grid gap-5 md:grid-cols-2">
            {predictions.map((p) => (
              <motion.div key={p.domain} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="h-full">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{pick(p.domainName, lang)}</CardTitle>
                      <span className={`text-sm font-semibold ${polarityColor(p.polarity)}`}>{p.score}/100</span>
                    </div>
                    <p className="text-sm font-medium text-gold">{pick(p.headline, lang)}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm leading-relaxed text-muted-foreground">{p.detail}</p>
                    {p.timing[0] && (
                      <p className="rounded-md bg-accent/40 p-2 text-xs">
                        <b>Best window:</b> {p.timing[0].label}
                      </p>
                    )}
                    <details className="text-xs text-muted-foreground">
                      <summary className="cursor-pointer text-gold">{t('result.howComputed')}</summary>
                      <ul className="mt-2 space-y-1">
                        {p.factors.slice(0, 6).map((f, i) => <li key={i}>• {f.text}</li>)}
                      </ul>
                    </details>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
          {marriage.ageBand && (
            <Card className="mt-6">
              <CardHeader><CardTitle className="text-lg">{pick({ en: 'Marriage timing', ta: 'திருமண காலம்' }, lang)}</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Likely age band {marriage.ageBand.from}–{marriage.ageBand.to}
                {' · '}{marriage.loveLeaning ? 'love-marriage leaning' : 'arranged leaning'}
                {' · '}divorce risk: {marriage.divorceRisk}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* LIFE TIMELINE (birth -> 120): date-wise dasa periods / year-wise */}
        <TabsContent value="timeline">
          <Card>
            <CardHeader><CardTitle>{t('result.timeline')}</CardTitle></CardHeader>
            <CardContent>
              <TimelineTab timeline={data.timeline} dateTimeline={data.dateTimeline} currentAge={currentAge} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* YOGA & DOSHA */}
        <TabsContent value="yogadosha">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{t('result.yogas')} ({h.yogas.length})</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {h.yogas.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
                {h.yogas.map((y) => (
                  <div key={y.key} className="rounded-lg border border-border/60 p-3">
                    <div className="flex items-center justify-between">
                      <b className="text-sm">{pick(y.name, lang)}</b>
                      <span className="text-xs text-gold">{Math.round(y.strength * 100)}%</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{y.explanation.meaning}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{lang === 'ta' ? 'கிரக இணைவு/பார்வை விதிகள்' : 'Graha Association Rules (Samyoga)'}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {/* Parivartana (mutual exchange) yogas join the association rules */}
                {h.yogas.filter((y) => y.key.startsWith('parivartana_')).map((y) => (
                  <div key={y.key} className="rounded-lg border border-emerald-400/50 bg-emerald-500/5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <b className="text-sm">{pick(y.name, lang)}</b>
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.6rem] font-semibold text-emerald-400">
                        {lang === 'ta' ? 'யோகம்' : 'Yoga'} {Math.round(y.strength * 100)}%
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{y.explanation.meaning}</p>
                    <p className="mt-1 text-[0.65rem] text-muted-foreground/70">
                      {y.participants.join(' ↔ ')} · {lang === 'ta' ? 'வீடுகள்' : 'houses'} {y.housesInvolved.join(' ↔ ')}
                    </p>
                  </div>
                ))}
                {/* Star-level exchanges (நட்சத்திர சார பரிவர்த்தனை) */}
                {h.nakshatraParivartana?.map((r) => (
                  <div
                    key={r.key}
                    className={`rounded-lg border p-3 ${r.kind === 'Dainya'
                      ? 'border-amber-400/50 bg-amber-500/5' : 'border-emerald-400/50 bg-emerald-500/5'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <b className="text-sm">{pick(r.name, lang)}</b>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.6rem] font-semibold ${r.kind === 'Dainya'
                        ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'}`}
                      >
                        {r.kind} {Math.round(r.strength * 100)}%
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{pick(r.effect, lang)}</p>
                    <p className="mt-1 text-[0.65rem] text-muted-foreground/70">
                      {r.stars.map((s) => `${s.planet} → ${pick(s.nakshatraName, lang)}`).join(' · ')}
                      {' · '}{lang === 'ta' ? 'வீடுகள்' : 'houses'} {r.housesInvolved.join(' & ')}
                    </p>
                  </div>
                ))}
                {h.samyoga?.map((s) => (
                  <div
                    key={s.key}
                    className={`rounded-lg border p-3 ${s.present
                      ? (s.polarity === 'bad' ? 'border-red-400/50 bg-red-500/5' : 'border-emerald-400/50 bg-emerald-500/5')
                      : 'border-border/50 opacity-60'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <b className="text-sm">{pick(s.name, lang)}</b>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.6rem] font-semibold ${s.present
                        ? (s.polarity === 'bad' ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-400')
                        : 'bg-border/40 text-muted-foreground'}`}
                      >
                        {s.present
                          ? (s.polarity === 'bad'
                            ? (lang === 'ta' ? 'உள்ளது' : 'Present')
                            : (lang === 'ta' ? 'யோகம்' : 'Yoga'))
                          : t('result.notPresent')}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{pick(s.effect, lang)}</p>
                    {s.present && s.associations.length > 0 && (
                      <p className="mt-1 text-[0.65rem] text-muted-foreground/70">
                        {s.associations.map((x) => `${x.a} ↔ ${x.b} (${x.how})`).join(' · ')}
                      </p>
                    )}
                    {!s.present && s.type === 'group' && s.brokenBy.length > 0 && (
                      <p className="mt-1 text-[0.65rem] text-muted-foreground/70">
                        {lang === 'ta' ? 'தூய்மை உடைந்தது: ' : 'Purity broken: '}
                        {s.brokenBy.slice(0, 3).map((x) => `${x.a} ↔ ${x.b}`).join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>{t('result.doshas')} ({presentDoshas.length})</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {presentDoshas.length === 0 && <p className="text-sm text-muted-foreground">{t('result.notPresent')}</p>}
                {presentDoshas.map((d) => (
                  <div key={d.key} className="rounded-lg border border-border/60 p-3">
                    <div className="flex items-center justify-between">
                      <b className="text-sm">{pick(d.name, lang)}</b>
                      <span className={`text-xs ${d.cancelled ? 'text-emerald-400' : 'text-destructive'}`}>
                        {d.cancelled ? t('result.cancelled') : `${Math.round(d.severity * 100)}%`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{d.explanation.meaning}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* REMEDIES */}
        <TabsContent value="remedies">
          <div className="grid gap-5 md:grid-cols-2">
            {data.horoscope.remedies.map((r, i) => {
              const isGraha = r.targetType === 'graha';
              const gr = r.remedy as never as {
                temple?: { name: Loc; place: string }; deity?: Loc; mantra?: { text: string; ta: string };
                gemstone?: { name: Loc; caution: string }; color?: Loc; fastingDay?: Loc;
                en?: string; ta?: string; temples?: string[];
              };
              return (
                <Card key={i}>
                  <CardHeader><CardTitle className="text-base capitalize">{r.target}</CardTitle></CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p className="text-muted-foreground">{r.why}</p>
                    {isGraha && gr.temple && (
                      <>
                        <p><b>{t('result.temple')}:</b> {pick(gr.temple.name, lang)} — {gr.temple.place}</p>
                        <p><b>{t('result.deity')}:</b> {pick(gr.deity as Loc, lang)}</p>
                        <p><b>{t('result.mantra')}:</b> <span className="text-xs">{lang === 'ta' ? gr.mantra?.ta : gr.mantra?.text}</span></p>
                        <p><b>{t('result.gemstone')}:</b> {pick(gr.gemstone!.name, lang)}</p>
                      </>
                    )}
                    {!isGraha && <p>{lang === 'ta' ? gr.ta : gr.en}</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function HoroscopePage() {
  return (
    <Suspense fallback={<div className="container py-20 text-center text-muted-foreground">Loading…</div>}>
      <HoroscopeView />
    </Suspense>
  );
}
