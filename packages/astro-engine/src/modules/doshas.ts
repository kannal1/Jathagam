/**
 * Dosha (affliction) detection with cancellation (parihara) checks.
 * Every dosha is returned with present true/false so the UI can show a full
 * checklist; severities are 0..1 and every verdict carries its reasoning.
 * Whole-sign houses, inclusive counting.
 */
import {
  GRAHAS, PLANET_NAMES, RASIS, angularSeparation, houseCountBetween, normalizeDegrees,
} from '../core/constants.js';
import type {
  Explanation, GrahaId, LocalizedName, PlanetPosition, RasiChart,
} from '../core/types.js';
import { aspectsOnPlanet, isNaturalBenefic } from './strength.js';

export interface DoshaResult {
  key: string;
  name: LocalizedName;
  present: boolean;
  /** 0..1 (0 when absent). */
  severity: number;
  cancelled: boolean;
  cancellationReasons: string[];
  affectedAreas: LocalizedName[];
  participants: GrahaId[];
  housesInvolved: number[];
  /** Keys the remedies module maps to pariharam suggestions. */
  remedyKeys: string[];
  explanation: Explanation;
}

type Ctx = {
  chart: RasiChart;
  lagnaRasi: number;
  byId: Map<GrahaId, PlanetPosition>;
  houseFrom: (baseRasi: number, g: GrahaId) => number;
};

function makeCtx(chart: RasiChart): Ctx {
  const byId = new Map<GrahaId, PlanetPosition>();
  for (const p of chart.planets) if (GRAHAS.includes(p.id as GrahaId)) byId.set(p.id as GrahaId, p);
  return {
    chart,
    lagnaRasi: chart.ascendant.rasi,
    byId,
    houseFrom: (baseRasi, g) => houseCountBetween(baseRasi, byId.get(g)!.rasi),
  };
}

function explain(method: string, meaning: string, factors: string[], confidence = 0.9): Explanation {
  return { method, meaning, factors, confidence };
}

const AREAS = {
  marriage:  { en: 'Marriage & partnership', ta: 'திருமணம்' },
  health:    { en: 'Health',                 ta: 'உடல்நலம்' },
  progeny:   { en: 'Children',               ta: 'குழந்தை பாக்கியம்' },
  mind:      { en: 'Mind & emotions',        ta: 'மனநிலை' },
  career:    { en: 'Career & status',        ta: 'தொழில்' },
  ancestors: { en: 'Ancestral matters',      ta: 'முன்னோர் விவகாரங்கள்' },
  longevity: { en: 'Longevity & obstacles',  ta: 'ஆயுளும் தடைகளும்' },
  wealth:    { en: 'Wealth',                 ta: 'செல்வம்' },
};

// --------------------------------------------------------------------------
// Chevvai (Manglik / Kuja) dosham
// --------------------------------------------------------------------------

const CHEVVAI_HOUSES = [1, 2, 4, 7, 8, 12];

/** Severity by house of Mars (from lagna). */
const CHEVVAI_SEVERITY: Record<number, number> = { 1: 1.0, 2: 0.6, 4: 0.5, 7: 0.8, 8: 0.9, 12: 0.5 };

export function chevvaiDosham(chart: RasiChart): DoshaResult {
  const ctx = makeCtx(chart);
  const mars = ctx.byId.get('mars')!;
  const bases: { label: string; rasi: number; weight: number }[] = [
    { label: 'lagna', rasi: ctx.lagnaRasi, weight: 1 },
    { label: 'Moon', rasi: ctx.byId.get('moon')!.rasi, weight: 0.5 },
    { label: 'Venus', rasi: ctx.byId.get('venus')!.rasi, weight: 0.5 },
  ];
  const hits = bases
    .map((b) => ({ ...b, house: houseCountBetween(b.rasi, mars.rasi) }))
    .filter((b) => CHEVVAI_HOUSES.includes(b.house));

  const cancellationReasons: string[] = [];
  // Standard exemption list (documented convention).
  if (mars.rasi === 0 || mars.rasi === 7) cancellationReasons.push('Mars in own sign (Mesham/Viruchigam)');
  if (mars.rasi === 9) cancellationReasons.push('Mars exalted in Magaram');
  const lagnaHit = hits.find((h) => h.label === 'lagna');
  if (lagnaHit?.house === 2 && (mars.rasi === 2 || mars.rasi === 5)) cancellationReasons.push('Mars in 2nd in Mithunam/Kanni');
  if (lagnaHit?.house === 4 && (mars.rasi === 0 || mars.rasi === 7)) cancellationReasons.push('Mars in 4th in own sign');
  if (lagnaHit?.house === 7 && (mars.rasi === 9 || mars.rasi === 3)) cancellationReasons.push('Mars in 7th in Magaram/Kadagam');
  if (lagnaHit?.house === 8 && (mars.rasi === 8 || mars.rasi === 11)) cancellationReasons.push('Mars in 8th in Dhanusu/Meenam');
  if (lagnaHit?.house === 12 && (mars.rasi === 1 || mars.rasi === 6)) cancellationReasons.push('Mars in 12th in Rishabam/Thulam');
  const softeners = aspectsOnPlanet('mars', chart.planets)
    .filter((h) => h.from === 'jupiter' || h.from === 'moon');
  if (softeners.length > 0) cancellationReasons.push(`Mars aspected by ${softeners.map((s) => s.from).join(', ')}`);
  if (ctx.byId.get('jupiter')!.rasi === mars.rasi || ctx.byId.get('moon')!.rasi === mars.rasi) {
    cancellationReasons.push('Mars conjunct Jupiter/Moon');
  }

  const present = hits.length > 0;
  const rawSeverity = present
    ? Math.max(...hits.map((h) => (CHEVVAI_SEVERITY[h.house] ?? 0.5) * h.weight))
    : 0;
  const cancelled = present && cancellationReasons.length > 0;
  const severity = cancelled ? rawSeverity * 0.3 : rawSeverity;

  return {
    key: 'chevvai',
    name: { en: 'Chevvai Dosham (Manglik)', ta: 'செவ்வாய் தோஷம்' },
    present,
    severity,
    cancelled,
    cancellationReasons,
    affectedAreas: [AREAS.marriage],
    participants: ['mars'],
    housesInvolved: hits.map((h) => h.house),
    remedyKeys: present ? ['chevvai', 'mars'] : [],
    explanation: explain(
      `Mars checked in houses ${CHEVVAI_HOUSES.join(',')} from lagna (weight 1), Moon and Venus (weight 0.5). `
      + (present ? `Found: ${hits.map((h) => `${h.house}th from ${h.label}`).join('; ')}.` : 'Not found from any basis.'),
      present
        ? 'Chevvai dosham can delay or strain marriage; matching with another Manglik chart or cancellation neutralises it.'
        : 'No Mars affliction to the marriage houses.',
      [
        `Mars in ${RASIS[mars.rasi].name.en} (${RASIS[mars.rasi].name.ta})`,
        ...hits.map((h) => `${h.house}th from ${h.label}`),
        ...cancellationReasons.map((r) => `cancellation: ${r}`),
      ],
    ),
  };
}

// --------------------------------------------------------------------------
// Kala Sarpa dosham
// --------------------------------------------------------------------------

const KALA_SARPA_TYPES: LocalizedName[] = [
  { en: 'Anantha',     ta: 'அனந்த' },
  { en: 'Kulika',      ta: 'குலிக' },
  { en: 'Vasuki',      ta: 'வாசுகி' },
  { en: 'Shankhapala', ta: 'சங்கபால' },
  { en: 'Padma',       ta: 'பத்ம' },
  { en: 'Mahapadma',   ta: 'மகாபத்ம' },
  { en: 'Thakshaka',   ta: 'தட்சக' },
  { en: 'Karkotaka',   ta: 'கார்கோடக' },
  { en: 'Shankachooda', ta: 'சங்கசூட' },
  { en: 'Ghataka',     ta: 'கடக' },
  { en: 'Vishadhara',  ta: 'விஷதர' },
  { en: 'Sheshanaga',  ta: 'சேஷநாக' },
];

export function kalaSarpaDosham(chart: RasiChart): DoshaResult {
  const ctx = makeCtx(chart);
  const rahu = ctx.byId.get('rahu')!;
  const ketu = ctx.byId.get('ketu')!;
  const seven = GRAHAS.filter((g) => g !== 'rahu' && g !== 'ketu');

  // Arc from Rahu to Ketu in zodiacal order; a planet is "inside" if its
  // longitude lies in (rahu, rahu+arc).
  const arc = normalizeDegrees(ketu.siderealLongitude - rahu.siderealLongitude); // 180 by construction
  let inside = 0;
  let onAxis = 0;
  const sides: string[] = [];
  for (const g of seven) {
    const p = ctx.byId.get(g)!;
    const rel = normalizeDegrees(p.siderealLongitude - rahu.siderealLongitude);
    if (angularSeparation(p.siderealLongitude, rahu.siderealLongitude) < 1
      || angularSeparation(p.siderealLongitude, ketu.siderealLongitude) < 1) onAxis++;
    else if (rel > 0 && rel < arc) { inside++; sides.push(`${g}: Rahu-side`); }
    else sides.push(`${g}: Ketu-side`);
  }
  const complete = (inside === 7 || inside === 0) && onAxis === 0;
  const partial = !complete && (inside >= 6 || inside <= 1);
  const present = complete || partial;
  const rahuHouse = houseCountBetween(ctx.lagnaRasi, rahu.rasi);
  const type = KALA_SARPA_TYPES[rahuHouse - 1];

  return {
    key: 'kalasarpa',
    name: {
      en: present ? `Kala Sarpa Dosham (${type.en})` : 'Kala Sarpa Dosham',
      ta: present ? `கால சர்ப்ப தோஷம் (${type.ta})` : 'கால சர்ப்ப தோஷம்',
    },
    present,
    severity: complete ? 0.85 : partial ? 0.45 : 0,
    cancelled: false,
    cancellationReasons: [],
    affectedAreas: [AREAS.longevity, AREAS.career, AREAS.mind],
    participants: ['rahu', 'ketu'],
    housesInvolved: [rahuHouse, houseCountBetween(ctx.lagnaRasi, ketu.rasi)],
    remedyKeys: present ? ['kalasarpa', 'rahu', 'ketu'] : [],
    explanation: explain(
      `All seven classical grahas checked against the Rahu->Ketu axis: ${inside}/7 on the Rahu side`
      + `${onAxis ? `, ${onAxis} within 1° of the axis (breaks completeness)` : ''}. `
      + (present ? `${complete ? 'Complete' : 'Partial'}; Rahu in house ${rahuHouse} names it ${type.en}.` : 'Planets fall on both sides — no dosham.'),
      present
        ? 'Kala Sarpa brings serpentine ups and downs — phases of steep rise and sudden obstacles; matures after Rahu dasa or age 42 traditionally.'
        : 'Planetary spread is balanced around the nodal axis.',
      sides,
    ),
  };
}

// --------------------------------------------------------------------------
// Kemadruma, Pitru, Naga, Guru Chandala, Grahan, Shrapit, Angarak, Sade Sati
// --------------------------------------------------------------------------

export function kemadrumaDosham(chart: RasiChart): DoshaResult {
  const ctx = makeCtx(chart);
  const moon = ctx.byId.get('moon')!;
  const flank = [(moon.rasi + 1) % 12, (moon.rasi + 11) % 12];
  const support = GRAHAS.filter((g) => {
    const p = ctx.byId.get(g);
    return p && !['sun', 'rahu', 'ketu', 'moon'].includes(g)
      && (flank.includes(p.rasi) || p.rasi === moon.rasi);
  });
  const present0 = support.length === 0;

  const cancellationReasons: string[] = [];
  if (present0) {
    for (const g of GRAHAS) {
      if (['rahu', 'ketu', 'moon'].includes(g)) continue;
      const h = houseCountBetween(moon.rasi, ctx.byId.get(g)!.rasi);
      if ([1, 4, 7, 10].includes(h)) { cancellationReasons.push(`${g} in kendra from Moon`); break; }
    }
    const moonHouse = houseCountBetween(ctx.lagnaRasi, moon.rasi);
    if ([1, 4, 7, 10].includes(moonHouse)) cancellationReasons.push('Moon itself in kendra from lagna');
    if (aspectsOnPlanet('moon', chart.planets).some((a) => a.from === 'jupiter')) {
      cancellationReasons.push('Moon aspected by Jupiter');
    }
  }
  const cancelled = present0 && cancellationReasons.length > 0;
  return {
    key: 'kemadruma',
    name: { en: 'Kemadruma Dosham', ta: 'கேமத்ரும தோஷம்' },
    present: present0,
    severity: present0 ? (cancelled ? 0.2 : 0.6) : 0,
    cancelled,
    cancellationReasons,
    affectedAreas: [AREAS.mind, AREAS.wealth],
    participants: ['moon'],
    housesInvolved: [houseCountBetween(ctx.lagnaRasi, moon.rasi)],
    remedyKeys: present0 ? ['moon'] : [],
    explanation: explain(
      'Checked 2nd/12th from the Moon and conjunctions (Sun/nodes excluded): '
      + (present0 ? 'the Moon is unsupported.' : `supported by ${support.join(', ')}.`),
      present0
        ? 'An isolated Moon classically brings emotional loneliness and fluctuating fortunes; cancellations soften it greatly.'
        : 'The Moon is flanked/conjoined by planets — no Kemadruma.',
      [...support.map((s) => `support: ${s}`), ...cancellationReasons.map((r) => `cancellation: ${r}`)],
    ),
  };
}

export function pitruDosham(chart: RasiChart): DoshaResult {
  const ctx = makeCtx(chart);
  const sun = ctx.byId.get('sun')!;
  const reasons: string[] = [];
  const afflictors: GrahaId[] = ['rahu', 'ketu', 'saturn'];
  for (const a of afflictors) {
    const p = ctx.byId.get(a)!;
    if (p.rasi === sun.rasi) reasons.push(`Sun conjunct ${a}`);
  }
  for (const hit of aspectsOnPlanet('sun', chart.planets)) {
    if (afflictors.includes(hit.from)) reasons.push(`Sun aspected by ${hit.from} (${hit.drishti}th drishti)`);
  }
  const ninthRasi = (ctx.lagnaRasi + 8) % 12;
  const ninthLord = RASIS[ninthRasi].lord;
  for (const a of ['rahu', 'ketu', 'saturn'] as GrahaId[]) {
    if (ctx.byId.get(a)!.rasi === ninthRasi) reasons.push(`${a} occupies the 9th house`);
    if (a !== ninthLord && ctx.byId.get(a)!.rasi === ctx.byId.get(ninthLord)!.rasi) {
      reasons.push(`9th lord ${ninthLord} conjunct ${a}`);
    }
  }
  const present = reasons.length > 0;
  return {
    key: 'pitru',
    name: { en: 'Pitru Dosham', ta: 'பித்ரு தோஷம்' },
    present,
    severity: present ? Math.min(1, 0.35 + 0.2 * reasons.length) : 0,
    cancelled: false,
    cancellationReasons: [],
    affectedAreas: [AREAS.ancestors, AREAS.progeny, AREAS.career],
    participants: present ? ['sun'] : [],
    housesInvolved: [9],
    remedyKeys: present ? ['pitru', 'sun'] : [],
    explanation: explain(
      'Sun (father-karaka) and the 9th house/lord checked for affliction by Rahu, Ketu and Saturn.',
      present
        ? 'Indicates karmic debts to ancestors; classically linked to delays in progeny and paternal-line troubles.'
        : 'Sun and the 9th house are free of nodal/Saturn affliction.',
      reasons.length ? reasons : ['no afflictions found'],
    ),
  };
}

export function nagaDosham(chart: RasiChart): DoshaResult {
  const ctx = makeCtx(chart);
  const reasons: string[] = [];
  const houses: number[] = [];
  // Implemented convention (documented; schools vary): Rahu/Ketu in
  // 1,2,5,7,8 from lagna, or conjunct Moon or Venus.
  for (const node of ['rahu', 'ketu'] as GrahaId[]) {
    const h = ctx.houseFrom(ctx.lagnaRasi, node);
    if ([1, 2, 5, 7, 8].includes(h)) { reasons.push(`${node} in house ${h}`); houses.push(h); }
    for (const soft of ['moon', 'venus'] as GrahaId[]) {
      if (ctx.byId.get(node)!.rasi === ctx.byId.get(soft)!.rasi) reasons.push(`${node} conjunct ${soft}`);
    }
  }
  const present = reasons.length > 0;
  return {
    key: 'naga',
    name: { en: 'Naga Dosham', ta: 'நாக தோஷம்' },
    present,
    severity: present ? Math.min(1, 0.3 + 0.15 * reasons.length) : 0,
    cancelled: false,
    cancellationReasons: [],
    affectedAreas: [AREAS.marriage, AREAS.progeny],
    participants: ['rahu', 'ketu'],
    housesInvolved: houses,
    remedyKeys: present ? ['naga', 'rahu', 'ketu'] : [],
    explanation: explain(
      'Convention used: Rahu/Ketu in houses 1, 2, 5, 7 or 8 from lagna, or conjunct Moon/Venus. '
      + '(Regional schools vary; this is the implemented rule.)',
      present
        ? 'Serpent affliction touching marriage and progeny houses; pariharam at Rahu/Ketu sthalams is traditional.'
        : 'Nodes do not afflict the marriage/progeny houses.',
      reasons.length ? reasons : ['no afflictions found'],
    ),
  };
}

function nodeConjunction(
  chart: RasiChart, target: GrahaId, key: string, en: string, ta: string,
  areas: LocalizedName[], meaningPresent: string,
): DoshaResult {
  const ctx = makeCtx(chart);
  const t = ctx.byId.get(target)!;
  const hits: { node: GrahaId; orb: number }[] = [];
  for (const node of ['rahu', 'ketu'] as GrahaId[]) {
    const n = ctx.byId.get(node)!;
    if (n.rasi === t.rasi) hits.push({ node, orb: angularSeparation(n.siderealLongitude, t.siderealLongitude) });
  }
  const present = hits.length > 0;
  const closest = present ? Math.min(...hits.map((h) => h.orb)) : NaN;
  return {
    key,
    name: { en, ta },
    present,
    severity: present ? Math.max(0.2, 1 - closest / 30) : 0,
    cancelled: false,
    cancellationReasons: [],
    affectedAreas: areas,
    participants: present ? [target, ...hits.map((h) => h.node)] : [],
    housesInvolved: present ? [houseCountBetween(ctx.lagnaRasi, t.rasi)] : [],
    remedyKeys: present ? [key, target] : [],
    explanation: explain(
      `${PLANET_NAMES[target].en} checked for same-sign conjunction with Rahu/Ketu`
      + (present ? ` — found with ${hits.map((h) => `${h.node} (orb ${h.orb.toFixed(1)}°)`).join(', ')}; severity scales inversely with orb.` : ' — none found.'),
      present ? meaningPresent : 'No nodal conjunction.',
      hits.map((h) => `${h.node} orb ${h.orb.toFixed(1)}°`),
    ),
  };
}

export function guruChandalaDosham(chart: RasiChart): DoshaResult {
  return nodeConjunction(chart, 'jupiter', 'guru_chandala',
    'Guru Chandala Dosham', 'குரு சண்டாள தோஷம்',
    [AREAS.mind, AREAS.wealth],
    'Jupiter\'s wisdom is distorted by the node: unconventional beliefs, misplaced trust; strengthen Guru.');
}

export function grahanDosham(chart: RasiChart): DoshaResult[] {
  const sun = nodeConjunction(chart, 'sun', 'surya_grahan',
    'Surya Grahan Dosham', 'சூரிய கிரகண தோஷம்',
    [AREAS.health, AREAS.career],
    'Birth near the eclipse axis of the Sun: vitality and father-significations need support.');
  const moon = nodeConjunction(chart, 'moon', 'chandra_grahan',
    'Chandra Grahan Dosham', 'சந்திர கிரகண தோஷம்',
    [AREAS.mind, AREAS.health],
    'Birth near the eclipse axis of the Moon: emotional sensitivity, mother-significations need support.');
  // Grahan requires tight orb (<12°): tighten the generic sign-conjunction rule.
  for (const d of [sun, moon]) {
    if (d.present) {
      const orbFactor = d.severity; // 1 - orb/30
      const orb = (1 - orbFactor) * 30;
      if (orb >= 12) { d.present = false; d.severity = 0; d.participants = []; d.remedyKeys = []; }
    }
  }
  return [sun, moon];
}

export function shrapitDosham(chart: RasiChart): DoshaResult {
  const ctx = makeCtx(chart);
  const saturn = ctx.byId.get('saturn')!;
  const rahu = ctx.byId.get('rahu')!;
  const reasons: string[] = [];
  if (saturn.rasi === rahu.rasi) reasons.push('Saturn conjunct Rahu (same sign)');
  else if (aspectsOnPlanet('rahu', chart.planets).some((a) => a.from === 'saturn')) {
    reasons.push('Saturn aspects Rahu');
  }
  const present = reasons.length > 0;
  return {
    key: 'shrapit',
    name: { en: 'Shrapit Dosham', ta: 'ஷ்ராபித் தோஷம்' },
    present,
    severity: present ? (saturn.rasi === rahu.rasi ? 0.7 : 0.4) : 0,
    cancelled: false,
    cancellationReasons: [],
    affectedAreas: [AREAS.longevity, AREAS.ancestors],
    participants: present ? ['saturn', 'rahu'] : [],
    housesInvolved: present ? [houseCountBetween(ctx.lagnaRasi, rahu.rasi)] : [],
    remedyKeys: present ? ['shrapit', 'saturn', 'rahu'] : [],
    explanation: explain(
      'Saturn-Rahu combination checked (conjunction or Saturn\'s drishti on Rahu).',
      present
        ? 'The Saturn-Rahu combination is read as carried-over karmic burden; steady dharmic remedies advised.'
        : 'No Saturn-Rahu combination.',
      reasons.length ? reasons : ['no combination found'],
    ),
  };
}

export function angarakDosham(chart: RasiChart): DoshaResult {
  return nodeConjunction(chart, 'mars', 'angarak',
    'Angarak Dosham', 'அங்காரக தோஷம்',
    [AREAS.mind, AREAS.health],
    'Mars with a node amplifies impulsiveness and accident-proneness; channel Mars constructively.');
}

export function sadeSatiAtBirth(chart: RasiChart): DoshaResult {
  const ctx = makeCtx(chart);
  const moon = ctx.byId.get('moon')!;
  const saturn = ctx.byId.get('saturn')!;
  const h = houseCountBetween(moon.rasi, saturn.rasi);
  const present = h === 12 || h === 1 || h === 2;
  const phase = h === 12 ? 1 : h === 1 ? 2 : 3;
  return {
    key: 'sade_sati_birth',
    name: { en: 'Sade Sati (at birth)', ta: 'ஏழரை சனி (பிறப்பில்)' },
    present,
    severity: present ? (h === 1 ? 0.6 : 0.4) : 0,
    cancelled: false,
    cancellationReasons: [],
    affectedAreas: [AREAS.mind, AREAS.health],
    participants: present ? ['saturn', 'moon'] : [],
    housesInvolved: present ? [houseCountBetween(ctx.lagnaRasi, saturn.rasi)] : [],
    remedyKeys: present ? ['saturn'] : [],
    explanation: explain(
      `Saturn is ${h} sign(s) from the natal Moon (12/1/2 constitutes Sade Sati${present ? `, phase ${phase}` : ''}).`,
      present
        ? 'Born during Sade Sati: early years carry Saturn\'s discipline; informational — the transit module tracks current Sade Sati.'
        : 'Not born under Sade Sati.',
      [`Saturn ${h} from Moon`],
    ),
  };
}

/** Run every dosha check. Present ones first, by severity. */
export function detectDoshas(chart: RasiChart): DoshaResult[] {
  const all = [
    chevvaiDosham(chart),
    kalaSarpaDosham(chart),
    kemadrumaDosham(chart),
    pitruDosham(chart),
    nagaDosham(chart),
    guruChandalaDosham(chart),
    ...grahanDosham(chart),
    shrapitDosham(chart),
    angarakDosham(chart),
    sadeSatiAtBirth(chart),
  ];
  return all.sort((a, b) => Number(b.present) - Number(a.present) || b.severity - a.severity);
}
