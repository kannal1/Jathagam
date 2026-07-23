/**
 * Bhava (house) analysis for the Tamil rasi chart.
 *
 *  - wholeSignHouses:   whole-sign (rasi = house) houses, the Tamil chart convention.
 *  - bhavaCusps:        Sripati (Porphyry-based) bhava madhya + sandhi longitudes.
 *  - equalHouseCusps:   equal houses of 30Â° anchored on the lagna degree.
 *  - planetsInBhava:    wrap-aware assignment of planets to Sripati/equal bhavas.
 *  - houseAspects:      graha drishti cast onto each whole-sign house.
 *  - functionalNature:  functional benefic/malefic/yogakaraka per graha for a lagna.
 *  - houseStrength:     documented 0..100 score for one house.
 *
 * All functions are pure and deterministic; longitudes are sidereal degrees [0,360).
 */
import {
  GRAHA_DRISHTI, GRAHAS, NATURAL_BENEFICS, NATURAL_MALEFICS, OWN_SIGNS, PLANET_NAMES, RASIS,
  angularSeparation, houseCountBetween, normalizeDegrees,
} from '../core/constants.js';
import {
  BHAVA_NAMES, FUNCTIONAL_NATURE_NAMES, HOUSE_SIGNIFICATIONS, SANDHI_NOTE,
} from './houses-data.js';
import { DIGNITY_POINTS, simpleDignity } from './houses-dignity.js';
import type {
  AscendantPosition, Explained, Explanation, GrahaId, LocalizedName,
  PlanetId, PlanetPosition, RasiChart,
} from '../core/types.js';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Houses counted as kendra (quadrant) from lagna. House 1 is also a trikona. */
export const KENDRA_HOUSES = [1, 4, 7, 10] as const;
/** Houses counted as trikona (trine) from lagna. */
export const TRIKONA_HOUSES = [1, 5, 9] as const;
/** Dusthana (adverse) houses. */
export const DUSTHANA_HOUSES = [6, 8, 12] as const;
/** Orb in degrees inside which a planet is flagged as sitting on a bhava sandhi. */
export const SANDHI_ORB_DEGREES = 1.5;

const GRAHA_SET = new Set<PlanetId>(GRAHAS);

function isGraha(id: PlanetId): id is GrahaId {
  return GRAHA_SET.has(id);
}

/** Arc measured forward (increasing longitude) from `from` to `to`, [0,360). */
function forwardArc(from: number, to: number): number {
  return normalizeDegrees(to - from);
}

/** Midpoint of the forward arc from `a` to `b`. */
function forwardMidpoint(a: number, b: number): number {
  return normalizeDegrees(a + forwardArc(a, b) / 2);
}

function assertValidRasi(rasi: number, label: string): void {
  if (!Number.isInteger(rasi) || rasi < 0 || rasi > 11) {
    throw new RangeError(`${label} must be an integer rasi index 0..11, got ${rasi}`);
  }
}

// ---------------------------------------------------------------------------
// 1. Whole-sign houses (Tamil rasi-chart convention)
// ---------------------------------------------------------------------------

export interface WholeSignHouse {
  /** 1..12 */
  house: number;
  name: LocalizedName;
  /** 0..11 */
  rasi: number;
  rasiName: LocalizedName;
  lord: GrahaId;
  lordName: LocalizedName;
  occupants: PlanetId[];
  /** Standard karakatva of the house. */
  significations: LocalizedName[];
}

/** House n occupies rasi (lagnaRasi + n - 1) mod 12 â€” the Tamil chart convention. */
export function wholeSignHouses(chart: RasiChart): Explained<WholeSignHouse[]> {
  const lagna = chart.ascendant.rasi;
  assertValidRasi(lagna, 'chart.ascendant.rasi');
  const houses: WholeSignHouse[] = [];
  for (let n = 1; n <= 12; n++) {
    const rasi = (lagna + n - 1) % 12;
    const info = RASIS[rasi];
    houses.push({
      house: n,
      name: BHAVA_NAMES[n - 1],
      rasi,
      rasiName: info.name,
      lord: info.lord,
      lordName: PLANET_NAMES[info.lord],
      occupants: [...(chart.occupants[rasi] ?? [])],
      significations: HOUSE_SIGNIFICATIONS[n - 1],
    });
  }
  const explanation: Explanation = {
    method: 'Whole-sign (rasi = bhava) houses: house n = (lagna rasi + n - 1) mod 12. '
      + 'Lords from classical sign rulership; occupants from the D1 chart.',
    meaning: `Lagna is ${RASIS[lagna].name.en}; each subsequent rasi is one full house. `
      + 'This is the counting used in the Tamil rasi chart.',
    factors: [`lagna rasi = ${RASIS[lagna].name.en} (${lagna})`],
    confidence: 1,
  };
  return { value: houses, explanation };
}

// ---------------------------------------------------------------------------
// 2. Bhava cusps: Sripati (Porphyry-based) and equal house
// ---------------------------------------------------------------------------

export interface BhavaCusp {
  /** 1..12 */
  bhava: number;
  /** Bhava madhya (cusp / mid-point of the bhava), sidereal degrees. */
  madhya: number;
  /** Bhava sandhi opening the bhava (midpoint with the previous madhya). */
  startSandhi: number;
  /** Bhava sandhi closing the bhava (= startSandhi of the next bhava). */
  endSandhi: number;
}

function cuspsFromMadhyas(madhyas: number[]): BhavaCusp[] {
  return madhyas.map((madhya, i) => ({
    bhava: i + 1,
    madhya,
    startSandhi: forwardMidpoint(madhyas[(i + 11) % 12], madhya),
    endSandhi: forwardMidpoint(madhya, madhyas[(i + 1) % 12]),
  }));
}

/**
 * Sripati bhava cusps (Porphyry trisection in the sidereal zodiac).
 * The four quadrant angles are Asc (madhya of bhava 1), IC (bhava 4),
 * Desc (bhava 7) and MC (bhava 10); each quadrant arc is trisected to yield
 * the intermediate madhyas, and each sandhi is the midpoint between adjacent
 * madhyas. A planet's bhava runs [startSandhi, endSandhi).
 */
export function bhavaCusps(ascendant: AscendantPosition): Explained<BhavaCusp[]> {
  const asc = normalizeDegrees(ascendant.siderealLongitude);
  const mc = normalizeDegrees(ascendant.mcSidereal);
  const eastArc = forwardArc(mc, asc); // MC -> Asc, spans houses 10..1
  if (eastArc <= 0 || eastArc >= 180) {
    throw new RangeError(
      `Degenerate angles for Sripati bhava: MC->Asc arc must lie in (0,180), got ${eastArc}`,
    );
  }
  const northArc = 180 - eastArc; // Asc -> IC, spans houses 1..4
  const ic = normalizeDegrees(mc + 180);
  const desc = normalizeDegrees(asc + 180);
  const madhyas = new Array<number>(12);
  madhyas[0] = asc;
  madhyas[3] = ic;
  madhyas[6] = desc;
  madhyas[9] = mc;
  madhyas[1] = normalizeDegrees(asc + northArc / 3);        // bhava 2
  madhyas[2] = normalizeDegrees(asc + (2 * northArc) / 3);  // bhava 3
  madhyas[4] = normalizeDegrees(ic + eastArc / 3);          // bhava 5
  madhyas[5] = normalizeDegrees(ic + (2 * eastArc) / 3);    // bhava 6
  madhyas[7] = normalizeDegrees(desc + northArc / 3);       // bhava 8
  madhyas[8] = normalizeDegrees(desc + (2 * northArc) / 3); // bhava 9
  madhyas[10] = normalizeDegrees(mc + eastArc / 3);         // bhava 11
  madhyas[11] = normalizeDegrees(mc + (2 * eastArc) / 3);   // bhava 12
  const explanation: Explanation = {
    method: 'Sripati (Porphyry-based) bhava: quadrants Asc->IC->Desc->MC trisected in ecliptic '
      + 'longitude; each cusp is the bhava madhya; bhava sandhi = midpoint between adjacent madhyas.',
    meaning: 'Bhava madhya is where a house gives its full results; near the sandhi results are weak.',
    factors: [
      `Asc (bhava 1 madhya) = ${asc.toFixed(4)}Â°`,
      `MC (bhava 10 madhya) = ${mc.toFixed(4)}Â°`,
      `MC->Asc quadrant = ${eastArc.toFixed(4)}Â°, Asc->IC quadrant = ${northArc.toFixed(4)}Â°`,
    ],
    confidence: 1,
  };
  return { value: cuspsFromMadhyas(madhyas), explanation };
}

/** Equal-house cusps: madhya of bhava n = Asc + 30Â·(n-1); sandhis at Â±15Â°. */
export function equalHouseCusps(ascendant: AscendantPosition): Explained<BhavaCusp[]> {
  const asc = normalizeDegrees(ascendant.siderealLongitude);
  const madhyas = Array.from({ length: 12 }, (_, i) => normalizeDegrees(asc + 30 * i));
  const explanation: Explanation = {
    method: 'Equal house: bhava madhya n = ascendant + 30Â°Â·(n-1); sandhi 15Â° either side.',
    meaning: 'Every bhava spans exactly 30Â° starting from the lagna degree.',
    factors: [`Asc = ${asc.toFixed(4)}Â°`],
    confidence: 1,
  };
  return { value: cuspsFromMadhyas(madhyas), explanation };
}

// ---------------------------------------------------------------------------
// 3. Planets in bhavas (wrap-aware, sandhi-flagged)
// ---------------------------------------------------------------------------

export interface BhavaPlacement {
  planet: PlanetId;
  planetName: LocalizedName;
  /** 1..12 â€” bhava whose [startSandhi, endSandhi) holds the sidereal longitude. */
  bhava: number;
  /** Angular distance (degrees) to the nearest bhava sandhi. */
  distanceToSandhi: number;
  /** true when within SANDHI_ORB_DEGREES of a sandhi â€” weak placement. */
  nearSandhi: boolean;
  note?: LocalizedName;
}

/** Assign each planet to the bhava whose [startSandhi, endSandhi) contains it. */
export function planetsInBhava(
  planets: PlanetPosition[],
  cusps: BhavaCusp[],
): Explained<BhavaPlacement[]> {
  if (cusps.length !== 12) {
    throw new RangeError(`Expected 12 bhava cusps, got ${cusps.length}`);
  }
  const placements = planets.map((p) => {
    const lon = normalizeDegrees(p.siderealLongitude);
    let cusp = cusps.find(
      (c) => forwardArc(c.startSandhi, lon) < forwardArc(c.startSandhi, c.endSandhi),
    );
    if (!cusp) {
      // Floating-point edge exactly on a shared boundary: fall back to nearest madhya.
      cusp = cusps.reduce((best, c) => (
        angularSeparation(lon, c.madhya) < angularSeparation(lon, best.madhya) ? c : best
      ));
    }
    const distanceToSandhi = Math.min(
      angularSeparation(lon, cusp.startSandhi),
      angularSeparation(lon, cusp.endSandhi),
    );
    const nearSandhi = distanceToSandhi <= SANDHI_ORB_DEGREES;
    const placement: BhavaPlacement = {
      planet: p.id,
      planetName: PLANET_NAMES[p.id],
      bhava: cusp.bhava,
      distanceToSandhi,
      nearSandhi,
    };
    if (nearSandhi) placement.note = SANDHI_NOTE;
    return placement;
  });
  const flagged = placements.filter((p) => p.nearSandhi).map((p) => p.planet);
  const explanation: Explanation = {
    method: 'Each planet is assigned to the bhava whose half-open sandhi interval '
      + '[startSandhi, endSandhi) contains its sidereal longitude (wrap-aware). '
      + `Planets within ${SANDHI_ORB_DEGREES}Â° of a sandhi are flagged weak.`,
    meaning: 'A planet near a bhava sandhi gives diluted results for both adjacent houses.',
    factors: flagged.length > 0
      ? flagged.map((id) => `${PLANET_NAMES[id].en} sits on a bhava sandhi`)
      : ['no planet within the sandhi orb'],
    confidence: 1,
  };
  return { value: placements, explanation };
}

// ---------------------------------------------------------------------------
// 4. Graha drishti onto whole-sign houses
// ---------------------------------------------------------------------------

export interface AspectOnHouse {
  planet: GrahaId;
  planetName: LocalizedName;
  /** Inclusive sign count from the planet's rasi to the house rasi (e.g. 7 = opposition). */
  drishti: number;
  fromRasi: number;
}

export interface HouseAspects {
  house: number;
  rasi: number;
  aspects: AspectOnHouse[];
}

/** For each whole-sign house, which grahas cast full graha drishti onto its rasi. */
export function houseAspects(chart: RasiChart): Explained<HouseAspects[]> {
  const lagna = chart.ascendant.rasi;
  assertValidRasi(lagna, 'chart.ascendant.rasi');
  const grahas = chart.planets.filter((p): p is PlanetPosition & { id: GrahaId } => isGraha(p.id));
  const result: HouseAspects[] = [];
  for (let n = 1; n <= 12; n++) {
    const rasi = (lagna + n - 1) % 12;
    const aspects: AspectOnHouse[] = [];
    for (const p of grahas) {
      const count = houseCountBetween(p.rasi, rasi);
      if (GRAHA_DRISHTI[p.id].includes(count)) {
        aspects.push({ planet: p.id, planetName: PLANET_NAMES[p.id], drishti: count, fromRasi: p.rasi });
      }
    }
    result.push({ house: n, rasi, aspects });
  }
  const explanation: Explanation = {
    method: 'Whole-sign graha drishti: a graha in rasi R aspects the rasi that is d signs away '
      + '(inclusive count) for each d in its special drishti set (all grahas 7; Mars 4,7,8; '
      + 'Jupiter 5,7,9; Saturn 3,7,10; Rahu/Ketu 5,7,9).',
    meaning: 'Aspects channel a graha\'s influence onto the affairs of the aspected house.',
    factors: result.flatMap((h) => h.aspects.map(
      (a) => `${a.planetName.en} casts ${a.drishti}th drishti on house ${h.house}`,
    )),
    confidence: 1,
  };
  return { value: result, explanation };
}

// ---------------------------------------------------------------------------
// 5. Functional nature per graha for a lagna
// ---------------------------------------------------------------------------

export type FunctionalNature = 'yogakaraka' | 'benefic' | 'malefic' | 'neutral' | 'mixed';

export interface FunctionalAssessment {
  planet: GrahaId;
  planetName: LocalizedName;
  /** Houses (1..12) whose rasis this graha owns for the given lagna. */
  ownedHouses: number[];
  nature: FunctionalNature;
  natureName: LocalizedName;
  reason: string;
}

function classifyLord(graha: GrahaId, owned: number[]): { nature: FunctionalNature; reason: string } {
  const kendraOwned = owned.filter((h) => h === 4 || h === 7 || h === 10);
  const trikonaOwned = owned.filter((h) => h === 5 || h === 9);
  if (kendraOwned.length > 0 && trikonaOwned.length > 0) {
    return {
      nature: 'yogakaraka',
      reason: `owns kendra house ${kendraOwned.join(',')} and trikona house ${trikonaOwned.join(',')}`,
    };
  }
  const beneficHouses = owned.filter((h) => h === 1 || h === 4 || h === 5 || h === 7 || h === 9 || h === 10);
  const maleficHouses: number[] = owned.filter((h) => h === 3 || h === 6 || h === 11);
  // 8th lordship is adverse unless the graha also owns lagna, or is a luminary.
  if (owned.includes(8) && !owned.includes(1) && graha !== 'sun' && graha !== 'moon') {
    maleficHouses.push(8);
  }
  if (beneficHouses.length > 0 && maleficHouses.length > 0) {
    return {
      nature: 'mixed',
      reason: `owns benefic house(s) ${beneficHouses.join(',')} but also ${maleficHouses.join(',')}`,
    };
  }
  if (beneficHouses.length > 0) {
    return { nature: 'benefic', reason: `owns kendra/trikona house(s) ${beneficHouses.join(',')}` };
  }
  if (maleficHouses.length > 0) {
    return { nature: 'malefic', reason: `owns trishadaya/dusthana house(s) ${maleficHouses.join(',')}` };
  }
  return { nature: 'neutral', reason: `owns only neutral house(s) ${owned.join(',') || 'none'}` };
}

/**
 * Functional benefic/malefic/yogakaraka classification for the given lagna,
 * computed from sign ownership (OWN_SIGNS) rather than a hardcoded per-lagna table:
 *  - kendra (4,7,10) and trikona (1,5,9) lords lean benefic;
 *  - 3, 6, 11 lords are functional malefics;
 *  - 2 and 12 lords are neutral (take the nature of their associations);
 *  - a graha owning BOTH a kendra and a trikona is yogakaraka;
 *  - Rahu/Ketu have no primary lordship: neutral, acting through dispositor/association.
 */
export function functionalNature(lagnaRasi: number): Explained<FunctionalAssessment[]> {
  assertValidRasi(lagnaRasi, 'lagnaRasi');
  const assessments = GRAHAS.map((graha) => {
    const ownedHouses = (graha === 'rahu' || graha === 'ketu')
      ? [] // nodes: co-rulership is not primary lordship for functional purposes
      : OWN_SIGNS[graha].map((sign) => houseCountBetween(lagnaRasi, sign)).sort((a, b) => a - b);
    const { nature, reason } = (graha === 'rahu' || graha === 'ketu')
      ? { nature: 'neutral' as const, reason: 'node: gives results of its dispositor and associations' }
      : classifyLord(graha, ownedHouses);
    return {
      planet: graha,
      planetName: PLANET_NAMES[graha],
      ownedHouses,
      nature,
      natureName: FUNCTIONAL_NATURE_NAMES[nature],
      reason,
    };
  });
  const yk = assessments.filter((a) => a.nature === 'yogakaraka').map((a) => a.planetName.en);
  const explanation: Explanation = {
    method: 'BPHS functional-lordship rules computed from OWN_SIGNS for the lagna: kendra/trikona '
      + 'lords benefic-leaning; 3/6/11 lords malefic; 2/12 lords neutral-by-association; '
      + 'conditional 8th-lord dosha; kendra+trikona ownership = yogakaraka.',
    meaning: `For ${RASIS[lagnaRasi].name.en} lagna${yk.length > 0 ? `, ${yk.join(', ')} is yogakaraka` : ', no graha is yogakaraka'}. `
      + 'Functional nature refines natural benefic/malefic status for this chart. '
      + '(Simplified: kendradhipati and maraka nuances are not scored here.)',
    factors: assessments.map((a) => `${a.planetName.en}: ${a.nature} (${a.reason})`),
    confidence: 0.9,
  };
  return { value: assessments, explanation };
}

// ---------------------------------------------------------------------------
// 6. House strength score
// ---------------------------------------------------------------------------

// Local dignity helper lives in houses-dignity.ts; re-exported for consumers.
export { DIGNITY_POINTS, simpleDignity } from './houses-dignity.js';
export type { SimpleDignity } from './houses-dignity.js';

export interface HouseStrengthComponent {
  label: string;
  points: number;
}

export interface HouseStrengthResult {
  house: number;
  name: LocalizedName;
  rasi: number;
  lord: GrahaId;
  /** 0..100 */
  score: number;
  components: HouseStrengthComponent[];
}

/**
 * Documented 0..100 strength score for one whole-sign house.
 * Base 50, then: natural-benefic occupant +10 / malefic âˆ’8 each;
 * benefic drishti +6 / malefic drishti âˆ’5 each; lord dignity âˆ’15..+20;
 * lord in kendra +8 / trikona +10 / dusthana âˆ’10 from lagna. Clamped to [0,100].
 */
export function houseStrength(house: number, chart: RasiChart): Explained<HouseStrengthResult> {
  if (!Number.isInteger(house) || house < 1 || house > 12) {
    throw new RangeError(`house must be an integer 1..12, got ${house}`);
  }
  const lagna = chart.ascendant.rasi;
  assertValidRasi(lagna, 'chart.ascendant.rasi');
  const rasi = (lagna + house - 1) % 12;
  const lord = RASIS[rasi].lord;
  const lordPos = chart.planets.find((p) => p.id === lord);
  if (!lordPos) {
    throw new Error(`Chart is missing the position of ${lord}, lord of house ${house}`);
  }
  const components: HouseStrengthComponent[] = [{ label: 'base', points: 50 }];

  // Occupants of the house rasi (classical grahas only).
  for (const id of chart.occupants[rasi] ?? []) {
    if (!isGraha(id)) continue;
    if (NATURAL_BENEFICS.includes(id)) {
      components.push({ label: `natural benefic ${PLANET_NAMES[id].en} occupies the house`, points: 10 });
    } else if (NATURAL_MALEFICS.includes(id)) {
      components.push({ label: `natural malefic ${PLANET_NAMES[id].en} occupies the house`, points: -8 });
    }
  }

  // Graha drishti onto the house rasi.
  for (const p of chart.planets) {
    if (!isGraha(p.id)) continue;
    const count = houseCountBetween(p.rasi, rasi);
    if (!GRAHA_DRISHTI[p.id].includes(count)) continue;
    if (NATURAL_BENEFICS.includes(p.id)) {
      components.push({ label: `benefic drishti from ${PLANET_NAMES[p.id].en} (${count}th)`, points: 6 });
    } else {
      components.push({ label: `malefic drishti from ${PLANET_NAMES[p.id].en} (${count}th)`, points: -5 });
    }
  }

  // Lord dignity + lord placement from lagna.
  const dignity = simpleDignity(lord, lordPos.rasi, lordPos.degreesInRasi);
  components.push({
    label: `lord ${PLANET_NAMES[lord].en} is ${dignity} in ${RASIS[lordPos.rasi].name.en}`,
    points: DIGNITY_POINTS[dignity],
  });
  const lordHouse = houseCountBetween(lagna, lordPos.rasi);
  if (TRIKONA_HOUSES.includes(lordHouse as typeof TRIKONA_HOUSES[number])) {
    components.push({ label: `lord in trikona house ${lordHouse} from lagna`, points: 10 });
  } else if (KENDRA_HOUSES.includes(lordHouse as typeof KENDRA_HOUSES[number])) {
    components.push({ label: `lord in kendra house ${lordHouse} from lagna`, points: 8 });
  } else if (DUSTHANA_HOUSES.includes(lordHouse as typeof DUSTHANA_HOUSES[number])) {
    components.push({ label: `lord in dusthana house ${lordHouse} from lagna`, points: -10 });
  }

  const raw = components.reduce((sum, c) => sum + c.points, 0);
  const score = Math.max(0, Math.min(100, raw));
  const explanation: Explanation = {
    method: 'Additive score, base 50: benefic occupant +10 / malefic âˆ’8; benefic drishti +6 / '
      + 'malefic âˆ’5; lord dignity (exalted +20 â€¦ debilitated âˆ’15); lord in trikona +10, '
      + 'kendra +8, dusthana âˆ’10 from lagna; clamped to 0..100.',
    meaning: `House ${house} (${BHAVA_NAMES[house - 1].en}) scores ${score}/100 â€” `
      + `${score >= 65 ? 'strong' : score >= 45 ? 'moderate' : 'weak'} support for its significations.`,
    factors: components.map((c) => `${c.label}: ${c.points >= 0 ? '+' : ''}${c.points}`),
    confidence: 0.85,
  };
  return {
    value: { house, name: BHAVA_NAMES[house - 1], rasi, lord, score, components },
    explanation,
  };
}
