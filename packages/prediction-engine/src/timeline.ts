/**
 * Life timeline (year-by-year to age 120) and periodic (daily/weekly/monthly/
 * yearly) forecasts. Year tone = natal strength, functional nature AND the
 * maraka/badhaka roles of the running dasa/bhukti lords; periodic tone adds
 * real transit gochara.
 */
import {
  FullHoroscope, PLANET_NAMES, bhuktisOf, detectNakshatraParivartana,
  detectSamyoga, detectYogas, gochara, houseCountBetween, marakaBadhaka,
  sadeSati, transitSnapshot,
} from '@jothidam/astro-engine';
import type {
  GrahaId, NakshatraParivartanaResult, SamyogaResult, YogaResult,
} from '@jothidam/astro-engine';
import { DOMAIN_CONFIG, lordOf } from './scoring.js';
import { polarityOf } from './scoring.js';
import { buildEventContext, buildYearEvents } from './timeline-events.js';
import type { Domain, Factor, PeriodicForecast, YearForecast } from './types.js';

const YEAR_MS = 365.25 * 86400000;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

type D = Exclude<Domain, 'general'>;
const TIMELINE_DOMAINS: D[] = ['career', 'marriage', 'health', 'wealth', 'education', 'foreign', 'children'];

/** How strongly a graha activates each domain for this chart (cached). */
function activationMap(h: FullHoroscope): Record<GrahaId, Partial<Record<D, number>>> {
  const map = {} as Record<GrahaId, Partial<Record<D, number>>>;
  const add = (g: GrahaId, d: D, v: number) => {
    map[g] = map[g] ?? {};
    map[g][d] = (map[g][d] ?? 0) + v;
  };
  for (const d of TIMELINE_DOMAINS) {
    const cfg = DOMAIN_CONFIG[d];
    cfg.houses.forEach((houseNo, i) => add(lordOf(h, houseNo), d, i === 0 ? 1 : 0.5));
    cfg.karakas.forEach((k) => add(k, d, 0.6));
    const primaryRasi = (h.chart.ascendant.rasi + cfg.houses[0] - 1) % 12;
    for (const occ of h.chart.occupants[primaryRasi] ?? []) add(occ as GrahaId, d, 0.4);
  }
  return map;
}

/** Maraka/badhaka roles for a chart, computed once per horoscope object. */
interface SpecialRoles {
  maraka: Set<GrahaId>;
  marakaSthanas: number[];
  badhaka: GrahaId;
  badhakaSthana: number;
  /** Role lords neutralised (நிவர்த்தி: neecha or in 6/8/12) -> good results. */
  neutralized: Set<GrahaId>;
  neutralizedReasons: Map<GrahaId, string>;
}
const rolesCache = new WeakMap<FullHoroscope, SpecialRoles>();

export function specialRoles(h: FullHoroscope): SpecialRoles {
  let roles = rolesCache.get(h);
  if (!roles) {
    const mb = h.houses?.marakaBadhaka ?? marakaBadhaka(h.chart);
    const neutralized = new Set<GrahaId>();
    const neutralizedReasons = new Map<GrahaId, string>();
    for (const m of mb.marakaLords) {
      if (m.neutralized) {
        neutralized.add(m.planet);
        neutralizedReasons.set(m.planet, m.neutralizedReasons.join('; '));
      }
    }
    if (mb.badhakaLord.neutralized) {
      neutralized.add(mb.badhakaLord.planet);
      neutralizedReasons.set(mb.badhakaLord.planet,
        [...(neutralizedReasons.get(mb.badhakaLord.planet) ? [neutralizedReasons.get(mb.badhakaLord.planet)!] : []),
          ...mb.badhakaLord.neutralizedReasons].join('; '));
    }
    roles = {
      maraka: new Set(mb.marakaLords.map((m) => m.planet)),
      marakaSthanas: [...mb.marakaSthanas],
      badhaka: mb.badhakaLord.planet,
      badhakaSthana: mb.badhakaSthana,
      neutralized,
      neutralizedReasons,
    };
    rolesCache.set(h, roles);
  }
  return roles;
}

/** Samyoga (இணைவு/பார்வை rule) participation per graha, cached per chart. */
interface SamyogaRoles {
  /** graha -> the fired BAD pair rule it participates in. */
  badPair: Map<GrahaId, SamyogaResult>;
  /** graha -> the fired pure-group yoga it participates in. */
  groupYoga: Map<GrahaId, SamyogaResult>;
  all: SamyogaResult[];
}
const samyogaCache = new WeakMap<FullHoroscope, SamyogaRoles>();

export function samyogaRoles(h: FullHoroscope): SamyogaRoles {
  let roles = samyogaCache.get(h);
  if (!roles) {
    const all = h.samyoga ?? detectSamyoga(h.chart);
    const badPair = new Map<GrahaId, SamyogaResult>();
    const groupYoga = new Map<GrahaId, SamyogaResult>();
    for (const r of all) {
      if (!r.present) continue;
      for (const p of r.participants) {
        if (r.polarity === 'bad') badPair.set(p, r);
        else groupYoga.set(p, r);
      }
    }
    roles = { badPair, groupYoga, all };
    samyogaCache.set(h, roles);
  }
  return roles;
}

/** Parivartana (பரிவர்த்தனை — mutual sign exchange) participation, cached. */
export interface ParivartanaRole {
  yoga: YogaResult;
  kind: 'Maha' | 'Khala' | 'Dainya';
}
const parivartanaCache = new WeakMap<FullHoroscope, Map<GrahaId, ParivartanaRole>>();

export function parivartanaRoles(h: FullHoroscope): Map<GrahaId, ParivartanaRole> {
  let map = parivartanaCache.get(h);
  if (!map) {
    map = new Map<GrahaId, ParivartanaRole>();
    const yogas = h.yogas ?? detectYogas(h.chart);
    for (const y of yogas) {
      if (!y.key.startsWith('parivartana_')) continue;
      const kind = (['Maha', 'Khala', 'Dainya'].find((k) => y.name.en.startsWith(k)) ?? 'Maha') as ParivartanaRole['kind'];
      for (const p of y.participants) map.set(p, { yoga: y, kind });
    }
    parivartanaCache.set(h, map);
  }
  return map;
}

/** Star-level exchange (நட்சத்திர சார பரிவர்த்தனை) participation, cached. */
const nakParivartanaCache = new WeakMap<FullHoroscope, Map<GrahaId, NakshatraParivartanaResult>>();

export function nakParivartanaRoles(h: FullHoroscope): Map<GrahaId, NakshatraParivartanaResult> {
  let map = nakParivartanaCache.get(h);
  if (!map) {
    map = new Map<GrahaId, NakshatraParivartanaResult>();
    const all = h.nakshatraParivartana ?? detectNakshatraParivartana(h.chart);
    for (const r of all) for (const p of r.planets) map.set(p, r);
    nakParivartanaCache.set(h, map);
  }
  return map;
}

/** One cited component of a period lord's quality (values in q units, -1..1). */
export interface QualityComponent {
  label: { en: string; ta: string };
  value: number;
  rule: string;
}

/**
 * SCHOOL-WEIGHTED period-lord quality (0..1), fully itemised.
 *
 * The rules the school supplied are the DOMINANT factors; the generic natal
 * strength contributes only a halved base so it can never drown them out:
 *   base        = 0.5 + (strength/100 - 0.5) x 0.5
 *   functional  = yogakaraka +0.12 / benefic +0.06 / malefic -0.08
 *   maraka      = -0.12  (badhaka -0.14); நிவர்த்தி (neecha or in 6/8/12)
 *                 replaces the burden with a +0.08 reversal bonus
 *   samyoga     = bad pair -0.10 x severity; pure group +0.10 x strength
 *   parivartana = Maha +0.10 x s / Khala +0.03 / Dainya -0.05
 *   nak. pariv. = Maha +0.08 x s / Khala +0.02 / Dainya -0.04
 */
const breakdownCache = new WeakMap<FullHoroscope, Map<GrahaId, { total: number; components: QualityComponent[] }>>();

export function lordQualityBreakdown(
  h: FullHoroscope, g: GrahaId,
): { total: number; components: QualityComponent[] } {
  let charts = breakdownCache.get(h);
  if (!charts) { charts = new Map(); breakdownCache.set(h, charts); }
  const cached = charts.get(g);
  if (cached) return cached;
  const result = computeBreakdown(h, g);
  charts.set(g, result);
  return result;
}

function computeBreakdown(
  h: FullHoroscope, g: GrahaId,
): { total: number; components: QualityComponent[] } {
  const components: QualityComponent[] = [];
  const rep = h.strengths[g]?.value;
  if (!rep) return { total: 0.5, components };

  components.push({
    label: { en: `Natal strength base (${Math.round(rep.score)}/100, half-weight)`, ta: `ஜாதக கிரக பலம் (${Math.round(rep.score)}/100, அரை எடை)` },
    value: 0.5 + (rep.score / 100 - 0.5) * 0.5,
    rule: 'base',
  });

  const fn = h.houses.functional.value.find((x) => x.planet === g);
  if (fn?.nature === 'yogakaraka') {
    components.push({ label: { en: 'Yogakaraka for this lagna', ta: 'இந்த லக்னத்திற்கு யோககாரகன்' }, value: 0.12, rule: 'functional' });
  } else if (fn?.nature === 'benefic') {
    components.push({ label: { en: 'Functional benefic', ta: 'செயல்பாட்டு சுபன்' }, value: 0.06, rule: 'functional' });
  } else if (fn?.nature === 'malefic') {
    components.push({ label: { en: 'Functional malefic', ta: 'செயல்பாட்டு பாபன்' }, value: -0.08, rule: 'functional' });
  }

  const roles = specialRoles(h);
  const isMaraka = roles.maraka.has(g);
  const isBadhaka = roles.badhaka === g;
  if ((isMaraka || isBadhaka) && roles.neutralized.has(g)) {
    components.push({
      label: {
        en: `நிவர்த்தி reversal (${roles.neutralizedReasons.get(g)}) — gives good results`,
        ta: `நிவர்த்தி — நீசம்/மறைவு (6,8,12) அடைந்த ${isMaraka ? 'மாரக' : ''}${isMaraka && isBadhaka ? '/' : ''}${isBadhaka ? 'பாதக' : ''}ாதிபதி நற்பலன் தரும்`,
      },
      value: 0.08,
      rule: 'nivarthi',
    });
  } else {
    if (isMaraka) {
      components.push({
        label: { en: `Marakadhipati (maraka sthana ${roles.marakaSthanas.join('/')})`, ta: `மாரகாதிபதி (மாரக ஸ்தானம் ${roles.marakaSthanas.join('/')})` },
        value: -0.12,
        rule: 'maraka',
      });
    }
    if (isBadhaka) {
      components.push({
        label: { en: `Badhakadhipati (house ${roles.badhakaSthana})`, ta: `பாதகாதிபதி (${roles.badhakaSthana}ஆம் வீடு)` },
        value: -0.14,
        rule: 'badhaka',
      });
    }
  }

  const sy = samyogaRoles(h);
  const pair = sy.badPair.get(g);
  if (pair) {
    components.push({
      label: { en: pair.name.en, ta: pair.name.ta },
      value: -0.10 * pair.strength,
      rule: `samyoga:${pair.key}`,
    });
  }
  const grp = sy.groupYoga.get(g);
  if (grp) {
    components.push({
      label: { en: grp.name.en, ta: grp.name.ta },
      value: 0.10 * grp.strength,
      rule: `samyoga:${grp.key}`,
    });
  }

  const pv = parivartanaRoles(h).get(g);
  if (pv) {
    components.push({
      label: {
        en: `${pv.kind} Parivartana (houses ${pv.yoga.housesInvolved.join(' ↔ ')})`,
        ta: `${pv.kind === 'Maha' ? 'மகா' : pv.kind === 'Khala' ? 'கள' : 'தைன்ய'} பரிவர்த்தனை (வீடுகள் ${pv.yoga.housesInvolved.join(' ↔ ')})`,
      },
      value: pv.kind === 'Maha' ? 0.10 * pv.yoga.strength : pv.kind === 'Khala' ? 0.03 : -0.05,
      rule: `parivartana:${pv.yoga.key}`,
    });
  }

  const npv = nakParivartanaRoles(h).get(g);
  if (npv) {
    components.push({
      label: {
        en: `Nakshatra Saara Parivartana (${npv.kind})`,
        ta: `நட்சத்திர சார பரிவர்த்தனை (${npv.kind === 'Maha' ? 'மகா' : npv.kind === 'Khala' ? 'கள' : 'தைன்ய'})`,
      },
      value: npv.kind === 'Maha' ? 0.08 * npv.strength : npv.kind === 'Khala' ? 0.02 : -0.04,
      rule: `nak-parivartana:${npv.key}`,
    });
  }

  const total = clamp(components.reduce((s, c) => s + c.value, 0), 0, 1);
  return { total, components };
}

/** Scalar convenience over lordQualityBreakdown — single source of truth. */
export function lordQuality(h: FullHoroscope, g: GrahaId): number {
  return lordQualityBreakdown(h, g).total;
}

/**
 * Year-by-year forecast from birth to `toAge` (default 120).
 * Each year: running mahadasa/bhukti at mid-year, tone from lord qualities,
 * domain notes where the lords activate a domain.
 */
export function lifeTimeline(h: FullHoroscope, toAge = 120): YearForecast[] {
  const acts = activationMap(h);
  const birth = h.time.utcDate.getTime();
  const out: YearForecast[] = [];
  const mahas = h.dasa.tree.mahadasas;
  const bhuktiCache = new Map<string, ReturnType<typeof bhuktisOf>>();
  const eventCtx = buildEventContext(h, (g) => lordQuality(h, g));

  for (let age = 0; age < toAge; age++) {
    const mid = birth + (age + 0.5) * YEAR_MS;
    const maha = mahas.find((m) => m.start.getTime() <= mid && mid < m.end.getTime());
    if (!maha) break;
    const key = `${maha.lord}-${maha.start.getTime()}`;
    if (!bhuktiCache.has(key)) bhuktiCache.set(key, bhuktisOf(maha));
    const bhukti = bhuktiCache.get(key)!.find((b) => b.start.getTime() <= mid && mid < b.end.getTime())
      ?? bhuktiCache.get(key)![0];

    const qm = lordQuality(h, maha.lord);
    const qb = lordQuality(h, bhukti.lord);
    const tone = Math.round((qm * 0.45 + qb * 0.55) * 100);

    const domains: YearForecast['domains'] = {};
    const highlights: string[] = [];
    const cautions: string[] = [];
    for (const d of TIMELINE_DOMAINS) {
      const a = (acts[maha.lord]?.[d] ?? 0) * 0.6 + (acts[bhukti.lord]?.[d] ?? 0);
      if (a < 0.4) continue;
      const strength = (qm * 0.4 + qb * 0.6);
      const score = Math.round(clamp(0.3 + a * 0.25 + (strength - 0.5), 0, 1) * 100);
      const lordName = PLANET_NAMES[bhukti.lord].en;
      const note = score >= 60
        ? `${lordName} bhukti activates ${d} positively (activation ${(a).toFixed(1)}, lord quality ${(qb * 100).toFixed(0)}%)`
        : score >= 40
          ? `${lordName} bhukti touches ${d} with mixed results`
          : `${lordName} bhukti tests ${d}; patience and remedies help`;
      domains[d] = { note, score };
      if (score >= 65) highlights.push(`${d}: ${lordName} period supportive`);
      if (score <= 38) cautions.push(`${d}: watch during ${lordName} bhukti`);
    }

    // Maraka / badhaka lords running as bhukti reshape the year's calculation.
    // NEUTRALIZATION (நிவர்த்தி): a role lord that is neecha or hidden in
    // 6/8/12 reverses — it gives good results, so it earns a highlight, not
    // a caution, and the health pressure is not applied.
    const roles = specialRoles(h);
    const bhuktiName = PLANET_NAMES[bhukti.lord].en;
    const bhuktiNeutralized = roles.neutralized.has(bhukti.lord);
    if (roles.maraka.has(bhukti.lord)) {
      if (bhuktiNeutralized) {
        highlights.push(`marakadhipati ${bhuktiName} is neutralized (${roles.neutralizedReasons.get(bhukti.lord)}) — its bhukti gives good results`);
      } else {
        const marakaScore = Math.round(clamp(qb - 0.18, 0, 1) * 100);
        const marakaNote = `${bhuktiName} is a marakadhipati (lord of maraka sthana ${roles.marakaSthanas.join('/')}) — health, vitality and elders need care this year (lord quality ${(qb * 100).toFixed(0)}%)`;
        const existing = domains.health;
        domains.health = existing && existing.score < marakaScore
          ? { ...existing, note: `${existing.note}; also: ${marakaNote}` }
          : { note: existing ? `${marakaNote}; ${existing.note}` : marakaNote, score: marakaScore };
        cautions.push(`health: marakadhipati ${bhuktiName} bhukti`);
      }
    }
    if (bhukti.lord === roles.badhaka) {
      if (bhuktiNeutralized) {
        highlights.push(`badhakadhipati ${bhuktiName} is neutralized (${roles.neutralizedReasons.get(bhukti.lord)}) — obstruction reverses into support`);
      } else {
        cautions.push(`obstacles: badhakadhipati ${bhuktiName} bhukti (lord of house ${roles.badhakaSthana}) — hindrances from unexpected quarters; badhaka pariharam advised`);
      }
    }
    if (roles.maraka.has(maha.lord) && roles.maraka.has(bhukti.lord)
      && !roles.neutralized.has(maha.lord) && !bhuktiNeutralized) {
      cautions.push('both dasa and bhukti lords are effective marakadhipatis — a classical health-vigilance period');
    }

    // Samyoga rules colour the periods of their participants.
    const sy = samyogaRoles(h);
    const syPair = sy.badPair.get(bhukti.lord);
    if (syPair) {
      cautions.push(`${syPair.name.en} in the birth chart: ${bhuktiName} bhukti carries it — ${syPair.effect.en}`);
    }
    const syGroup = sy.groupYoga.get(bhukti.lord);
    if (syGroup) {
      highlights.push(`${syGroup.name.en} holds in the chart — ${bhuktiName} bhukti expresses the yoga`);
    }

    // Parivartana yoga: the exchange lords' periods express the exchange.
    const pv = parivartanaRoles(h).get(bhukti.lord);
    if (pv) {
      const houses = pv.yoga.housesInvolved.join(' ↔ ');
      if (pv.kind === 'Dainya') {
        cautions.push(`Dainya Parivartana (houses ${houses}): ${bhuktiName} bhukti — initial difficulty, gains follow persistence`);
      } else if (pv.kind === 'Khala') {
        highlights.push(`Khala Parivartana (houses ${houses}): ${bhuktiName} bhukti — results fluctuate but net positive`);
      } else {
        highlights.push(`Maha Parivartana (houses ${houses}): ${bhuktiName} bhukti — the exchanged houses strengthen each other powerfully`);
      }
    }

    // Star-level exchange: the partner's significations deliver through this period.
    const npv = nakParivartanaRoles(h).get(bhukti.lord);
    if (npv) {
      const partner = npv.planets.find((p) => p !== bhukti.lord)!;
      const line = `${npv.name.en}: ${bhuktiName} bhukti also delivers ${PLANET_NAMES[partner].en}'s results (star-lord exchange)`;
      if (npv.kind === 'Dainya') cautions.push(`${line} — after initial difficulty`);
      else highlights.push(line);
    }

    const startDate = new Date(birth + age * YEAR_MS);
    out.push({
      age,
      year: startDate.getUTCFullYear(),
      startIso: startDate.toISOString(),
      mahadasa: maha.lord,
      bhukti: bhukti.lord,
      tone,
      polarity: polarityOf(tone),
      domains,
      highlights,
      cautions,
      events: buildYearEvents(eventCtx, maha, bhukti, bhuktiCache.get(key)!, startDate.getTime(), age),
    });
  }
  return out;
}

/** Periodic forecast (daily/weekly/monthly/yearly) — dasa tone + real gochara. */
export function periodicForecast(
  h: FullHoroscope,
  period: PeriodicForecast['period'],
  fromDate: Date,
): PeriodicForecast {
  const days = period === 'daily' ? 1 : period === 'weekly' ? 7 : period === 'monthly' ? 30 : 365;
  const end = new Date(fromDate.getTime() + days * 86400000);
  const moonRasi = h.birthDetails.moonRasi.index;

  const snap = transitSnapshot(fromDate, h.time.ayanamsaSystem);
  const g = gochara(moonRasi, snap, fromDate);
  const ss = sadeSati(moonRasi, snap, fromDate, h.time.ayanamsaSystem);

  const factors: Factor[] = [];
  for (const e of g.entries) {
    const w = e.effective === 'good' ? (e.planet === 'jupiter' || e.planet === 'saturn' ? 0.35 : 0.15)
      : e.effective === 'neutral' ? 0
        : (e.planet === 'saturn' || e.planet === 'rahu' || e.planet === 'ketu' ? -0.25 : -0.1);
    if (w !== 0) factors.push({ text: `${PLANET_NAMES[e.planet].en} transit: ${e.note}`, weight: w, source: 'gochara' });
  }
  if (ss.active) {
    factors.push({ text: `Sade Sati ${ss.phaseName?.en ?? ''} is running`, weight: -0.3, source: 'sade sati' });
  }
  const current = h.dasa.current;
  if (current) {
    const bhuktiLord = current.bhukti.period.lord;
    const qb = lordQuality(h, bhuktiLord);
    factors.push({
      text: `Running ${PLANET_NAMES[current.mahadasa.period.lord].en} dasa / ${PLANET_NAMES[bhuktiLord].en} bhukti (lord quality ${(qb * 100).toFixed(0)}%)`,
      weight: (qb - 0.5) * 0.8,
      source: 'dasa',
    });
    const roles = specialRoles(h);
    const isNeutralized = roles.neutralized.has(bhuktiLord);
    if (roles.maraka.has(bhuktiLord)) {
      factors.push(isNeutralized
        ? {
          text: `Bhukti lord ${PLANET_NAMES[bhuktiLord].en} is a NEUTRALIZED marakadhipati (${roles.neutralizedReasons.get(bhuktiLord)}) — gives good results`,
          weight: 0.1,
          source: 'maraka-neutralized',
        }
        : {
          text: `Bhukti lord ${PLANET_NAMES[bhuktiLord].en} is a marakadhipati (lord of ${roles.marakaSthanas.join('/')}) — health care advised`,
          weight: -0.15,
          source: 'maraka',
        });
    }
    if (bhuktiLord === roles.badhaka) {
      factors.push(isNeutralized
        ? {
          text: `Bhukti lord ${PLANET_NAMES[bhuktiLord].en} is a NEUTRALIZED badhakadhipati (${roles.neutralizedReasons.get(bhuktiLord)}) — obstruction reverses into support`,
          weight: 0.1,
          source: 'badhaka-neutralized',
        }
        : {
          text: `Bhukti lord ${PLANET_NAMES[bhuktiLord].en} is the badhakadhipati (lord of house ${roles.badhakaSthana}) — expect and pre-empt obstructions`,
          weight: -0.15,
          source: 'badhaka',
        });
    }
  }
  const sum = factors.reduce((s, f) => s + f.weight, 0);
  const tone = Math.round(clamp(0.5 + sum / 3, 0, 1) * 100);

  const acts = activationMap(h);
  const domains: PeriodicForecast['domains'] = {};
  if (current) {
    for (const d of TIMELINE_DOMAINS) {
      const a = (acts[current.mahadasa.period.lord]?.[d] ?? 0) * 0.6
        + (acts[current.bhukti.period.lord]?.[d] ?? 0);
      if (a < 0.4) continue;
      const score = Math.round(clamp(tone / 100 + (a - 0.6) * 0.2, 0, 1) * 100);
      domains[d] = {
        score,
        note: `${d} is activated by the running period lords (activation ${a.toFixed(1)})`,
      };
    }
  }

  const jup = g.entries.find((e) => e.planet === 'jupiter');
  const sat = g.entries.find((e) => e.planet === 'saturn');
  const summary = [
    tone >= 62 ? 'A supportive stretch — move important work forward.'
      : tone >= 42 ? 'A workable stretch with mixed currents — prioritise and pace.'
        : 'A testing stretch — consolidate, avoid new launches, use the remedies.',
    jup ? `Jupiter is ${jup.effective} for your Moon sign (${jup.note}).` : '',
    sat ? `Saturn is ${sat.effective} (${sat.note}).` : '',
    ss.active ? `Sade Sati (${ss.phaseName?.en}) continues until ~${ss.endsAt?.toISOString().slice(0, 10) ?? 'window end'}.` : '',
  ].filter(Boolean).join(' ');

  return {
    period,
    startIso: fromDate.toISOString(),
    endIso: end.toISOString(),
    tone,
    polarity: polarityOf(tone),
    summary,
    domains,
    factors: factors.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
    explanation: {
      method: 'Tone = squashed sum of gochara verdicts (each transiting graha vs natal Moon sign, '
        + 'with vedha), Sade Sati state and the running dasa/bhukti lords\' natal quality.',
      meaning: summary,
      factors: factors.slice(0, 8).map((f) => `${f.weight >= 0 ? '+' : ''}${f.weight.toFixed(2)} ${f.text}`),
      confidence: 0.7,
    },
  };
}
