/**
 * Transits (gochara): current sky vs natal chart.
 * Classical moon-sign gochara favourability with vedha (obstruction) checks,
 * Sade Sati phases with real exit dates, and Jupiter/Saturn transit reports.
 */
import {
  GRAHAS, PLANET_NAMES, RASIS, houseCountBetween, normalizeDegrees,
} from '../core/constants.js';
import { computeAllPlanets } from '../core/chart.js';
import { ayanamsaDegrees, searchLongitudeCrossing } from '../core/ephemeris.js';
import type {
  AyanamsaSystem, Explanation, GrahaId, LocalizedName, PlanetPosition,
} from '../core/types.js';

/** Favourable houses from the natal Moon, per graha (classical gochara). */
export const GOCHARA_FAVOURABLE: Record<GrahaId, number[]> = {
  sun:     [3, 6, 10, 11],
  moon:    [1, 3, 6, 7, 10, 11],
  mars:    [3, 6, 11],
  mercury: [2, 4, 6, 8, 10, 11],
  jupiter: [2, 5, 7, 9, 11],
  venus:   [1, 2, 3, 4, 5, 8, 9, 11, 12],
  saturn:  [3, 6, 11],
  rahu:    [3, 6, 11],
  ketu:    [3, 6, 11],
};

/**
 * Vedha (obstruction) positions: transiting in a favourable house is nullified
 * if another planet transits the paired vedha house. Standard table keyed as
 * {favourable house: vedha house} per graha (Sun-Saturn; nodes have none).
 */
export const GOCHARA_VEDHA: Partial<Record<GrahaId, Record<number, number>>> = {
  sun:     { 3: 9, 6: 12, 10: 4, 11: 5 },
  moon:    { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  mars:    { 3: 12, 6: 9, 11: 5 },
  mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  venus:   { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  saturn:  { 3: 12, 6: 9, 11: 5 },
};

export interface GocharaEntry {
  planet: GrahaId;
  planetName: LocalizedName;
  transitRasi: number;
  transitRasiName: LocalizedName;
  houseFromMoon: number;
  favourable: boolean;
  vedhaBy: GrahaId | null;
  /** net verdict after vedha. */
  effective: 'good' | 'neutral' | 'bad';
  note: string;
}

export interface GocharaReport {
  atUtc: Date;
  natalMoonRasi: number;
  entries: GocharaEntry[];
  explanation: Explanation;
}

/** Sidereal positions of all planets at an arbitrary date. */
export function transitSnapshot(dateUtc: Date, ayanamsa: AyanamsaSystem = 'lahiri'): PlanetPosition[] {
  return computeAllPlanets(dateUtc, ayanamsaDegrees(ayanamsa, dateUtc), { ayanamsa });
}

export function gochara(natalMoonRasi: number, snapshot: PlanetPosition[], atUtc: Date): GocharaReport {
  const byId = new Map(snapshot.map((p) => [p.id, p]));
  const entries: GocharaEntry[] = [];
  for (const g of GRAHAS) {
    const p = byId.get(g);
    if (!p) continue;
    const house = houseCountBetween(natalMoonRasi, p.rasi);
    const favourable = GOCHARA_FAVOURABLE[g].includes(house);
    let vedhaBy: GrahaId | null = null;
    if (favourable) {
      const vedhaHouse = GOCHARA_VEDHA[g]?.[house];
      if (vedhaHouse) {
        for (const other of GRAHAS) {
          if (other === g) continue;
          // Father-son pairs (Sun-Saturn, Moon-Mercury) do not obstruct each other.
          if ((g === 'sun' && other === 'saturn') || (g === 'saturn' && other === 'sun')) continue;
          if ((g === 'moon' && other === 'mercury') || (g === 'mercury' && other === 'moon')) continue;
          const op = byId.get(other);
          if (op && houseCountBetween(natalMoonRasi, op.rasi) === vedhaHouse) { vedhaBy = other; break; }
        }
      }
    }
    const effective = favourable ? (vedhaBy ? 'neutral' : 'good') : 'bad';
    entries.push({
      planet: g,
      planetName: PLANET_NAMES[g],
      transitRasi: p.rasi,
      transitRasiName: RASIS[p.rasi].name,
      houseFromMoon: house,
      favourable,
      vedhaBy,
      effective,
      note: favourable
        ? vedhaBy
          ? `favourable ${house}th from Moon, but obstructed (vedha) by ${vedhaBy}`
          : `favourable ${house}th from Moon`
        : `${house}th from Moon — not among ${GOCHARA_FAVOURABLE[g].join(',')}`,
    });
  }
  return {
    atUtc,
    natalMoonRasi,
    entries,
    explanation: {
      method: 'Each graha\'s transit house counted from the NATAL MOON sign (chandra lagna gochara). '
        + 'Favourable-house table per classical gochara; vedha obstruction checked against the '
        + 'standard paired houses (Sun-Saturn and Moon-Mercury exempt from mutually obstructing).',
      meaning: 'Good transits time opportunities; obstructed or adverse ones counsel patience.',
      factors: entries.map((e) => `${e.planet}: ${e.note}`),
      confidence: 0.85,
    },
  };
}

export interface SadeSatiReport {
  active: boolean;
  /** 1 = rising (12th), 2 = peak (1st), 3 = setting (2nd). */
  phase: 0 | 1 | 2 | 3;
  phaseName: LocalizedName | null;
  saturnRasi: number;
  houseFromMoon: number;
  /** When Saturn leaves the current sign (real crossing search). */
  currentSignExit: Date | null;
  /** When the whole Sade Sati ends (Saturn exits the 2nd from Moon). */
  endsAt: Date | null;
  explanation: Explanation;
}

const PHASE_NAMES: LocalizedName[] = [
  { en: 'Rising phase (Saturn in 12th from Moon)', ta: 'ஏறும் நிலை' },
  { en: 'Peak phase (Saturn over natal Moon)', ta: 'உச்ச நிலை' },
  { en: 'Setting phase (Saturn in 2nd from Moon)', ta: 'இறங்கும் நிலை' },
];

export function sadeSati(
  natalMoonRasi: number, snapshot: PlanetPosition[], atUtc: Date,
  ayanamsa: AyanamsaSystem = 'lahiri',
): SadeSatiReport {
  const saturn = snapshot.find((p) => p.id === 'saturn')!;
  const house = houseCountBetween(natalMoonRasi, saturn.rasi);
  const active = house === 12 || house === 1 || house === 2;
  const phase = (house === 12 ? 1 : house === 1 ? 2 : house === 2 ? 3 : 0) as 0 | 1 | 2 | 3;

  // Real boundary crossings: Saturn's sidereal sign boundaries expressed as
  // tropical targets (sidereal boundary + ayanamsa).
  const ayan = ayanamsaDegrees(ayanamsa, atUtc);
  const nextSignBoundary = normalizeDegrees((saturn.rasi + 1) * 30 + ayan);
  const currentSignExit = searchLongitudeCrossing('saturn', nextSignBoundary, atUtc, 3 * 365.25 * 1.2);
  let endsAt: Date | null = null;
  if (active) {
    const endBoundarySidereal = normalizeDegrees((natalMoonRasi + 2) * 30); // exit of 2nd from Moon
    endsAt = searchLongitudeCrossing(
      'saturn', normalizeDegrees(endBoundarySidereal + ayan), atUtc, (4 - phase) * 3 * 365.25,
    );
  }

  return {
    active,
    phase,
    phaseName: active ? PHASE_NAMES[phase - 1] : null,
    saturnRasi: saturn.rasi,
    houseFromMoon: house,
    currentSignExit,
    endsAt,
    explanation: {
      method: `Transit Saturn is in ${RASIS[saturn.rasi].name.en}, house ${house} from the natal Moon `
        + `(${RASIS[natalMoonRasi].name.en}). Sade Sati = houses 12, 1, 2. Exit dates found by searching `
        + 'Saturn\'s real longitude crossings of the sidereal sign boundaries.',
      meaning: active
        ? 'Sade Sati is running: a 7.5-year Saturn discipline cycle over the emotional self — steady effort, patience and health care are rewarded.'
        : 'Sade Sati is not running.',
      factors: [`Saturn house from Moon: ${house}`,
        currentSignExit ? `Saturn leaves current sign ~${currentSignExit.toISOString().slice(0, 10)}` : 'sign exit beyond search window',
        endsAt ? `Sade Sati ends ~${endsAt.toISOString().slice(0, 10)}` : ''],
      confidence: 0.95,
    },
  };
}

export interface SinglePlanetTransit {
  planet: GrahaId;
  rasi: number;
  rasiName: LocalizedName;
  houseFromMoon: number;
  favourable: boolean;
  nextSignEntry: Date | null;
  explanation: Explanation;
}

/** Transit report for one slow planet (typically Jupiter or Saturn). */
export function planetTransit(
  planet: GrahaId, natalMoonRasi: number, snapshot: PlanetPosition[], atUtc: Date,
  ayanamsa: AyanamsaSystem = 'lahiri',
): SinglePlanetTransit {
  const p = snapshot.find((x) => x.id === planet)!;
  const house = houseCountBetween(natalMoonRasi, p.rasi);
  const favourable = GOCHARA_FAVOURABLE[planet].includes(house);
  const ayan = ayanamsaDegrees(ayanamsa, atUtc);
  const searchYears = planet === 'saturn' ? 3.2 : planet === 'jupiter' ? 1.6 : 1.2;
  const nextSignEntry = (planet === 'rahu' || planet === 'ketu')
    ? null // nodes move backwards; sign-entry search not meaningful with forward crossing
    : searchLongitudeCrossing(planet, normalizeDegrees((p.rasi + 1) * 30 + ayan), atUtc, searchYears * 365.25);
  return {
    planet,
    rasi: p.rasi,
    rasiName: RASIS[p.rasi].name,
    houseFromMoon: house,
    favourable,
    nextSignEntry,
    explanation: {
      method: `${PLANET_NAMES[planet].en} transits ${RASIS[p.rasi].name.en}, house ${house} from natal Moon; `
        + 'next sign entry from a real longitude-crossing search.',
      meaning: favourable
        ? `A supportive ${PLANET_NAMES[planet].en} transit for this Moon sign.`
        : `A testing ${PLANET_NAMES[planet].en} transit for this Moon sign.`,
      factors: [`house from Moon: ${house}`,
        nextSignEntry ? `enters next sign ~${nextSignEntry.toISOString().slice(0, 10)}` : 'retrograde-dominant or beyond window'],
      confidence: 0.9,
    },
  };
}
