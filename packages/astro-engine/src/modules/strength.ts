/**
 * Navagraha dignity & strength analysis.
 *
 * - Dignity ladder: uccha (exalted) / moolatrikona / own / compound
 *   friendship with the dispositor (BPHS panchadha maitri) / neecha.
 * - Uccha bala: linear strength by angular distance from the debilitation
 *   point (1 at exact exaltation, 0 at exact debilitation).
 * - Combustion (asta), planetary war (graha yuddha), retrogression (vakra),
 *   natural benefic/malefic status, drishti and conjunctions.
 * - A documented composite 0..100 score ("shadbala-lite") per graha.
 */
import {
  COMBUSTION_ORB, EXALTATION, GRAHA_DRISHTI, GRAHAS, MOOLATRIKONA,
  NATURAL_ENEMIES, NATURAL_FRIENDS, OWN_SIGNS, PLANET_NAMES, RASIS,
  angularSeparation, debilitationRasi, normalizeDegrees,
} from '../core/constants.js';
import type {
  Explained, Explanation, GrahaId, LocalizedName, PlanetId, PlanetPosition, RasiChart,
} from '../core/types.js';

export type Dignity =
  | 'exalted' | 'moolatrikona' | 'own' | 'great_friend' | 'friend'
  | 'neutral' | 'enemy' | 'great_enemy' | 'debilitated';

export const DIGNITY_NAMES: Record<Dignity, LocalizedName> = {
  exalted:      { en: 'Exalted (Uccham)',        ta: 'உச்சம்' },
  moolatrikona: { en: 'Moolatrikona',            ta: 'மூலத்திரிகோணம்' },
  own:          { en: 'Own house (Aatchi)',      ta: 'ஆட்சி' },
  great_friend: { en: 'Great friend\'s house',   ta: 'அதிநட்பு வீடு' },
  friend:       { en: 'Friend\'s house',         ta: 'நட்பு வீடு' },
  neutral:      { en: 'Neutral house',           ta: 'சம வீடு' },
  enemy:        { en: 'Enemy\'s house',          ta: 'பகை வீடு' },
  great_enemy:  { en: 'Great enemy\'s house',    ta: 'அதிபகை வீடு' },
  debilitated:  { en: 'Debilitated (Neecham)',   ta: 'நீசம்' },
};

type Relation = 'friend' | 'neutral' | 'enemy';

function naturalRelation(a: GrahaId, b: GrahaId): Relation {
  if (NATURAL_FRIENDS[a].includes(b)) return 'friend';
  if (NATURAL_ENEMIES[a].includes(b)) return 'enemy';
  return 'neutral';
}

/**
 * Tatkalika (temporal) relation: grahas placed 2,3,4,10,11,12 signs away
 * (inclusive counting) from a graha's sign are its temporal friends.
 */
function temporalRelation(fromRasi: number, toRasi: number): Relation {
  const count = ((toRasi - fromRasi + 12) % 12) + 1;
  return [2, 3, 4, 10, 11, 12].includes(count) ? 'friend' : 'enemy';
}

/** Panchadha maitri: natural x temporal composition. */
export function compoundRelation(natural: Relation, temporal: Relation): Dignity {
  if (natural === 'friend') return temporal === 'friend' ? 'great_friend' : 'neutral';
  if (natural === 'enemy') return temporal === 'friend' ? 'neutral' : 'great_enemy';
  return temporal === 'friend' ? 'friend' : 'enemy';
}

export interface DignityResult {
  planet: GrahaId;
  dignity: Dignity;
  dignityName: LocalizedName;
  rasi: number;
  /** Lord of the occupied sign. */
  dispositor: GrahaId;
  reason: string;
}

/**
 * Dignity of a graha at a sidereal longitude. `allPlanets` is needed for the
 * temporal (tatkalika) part of the friendship computation.
 */
export function planetDignity(
  planet: GrahaId,
  siderealLongitude: number,
  allPlanets: PlanetPosition[],
): DignityResult {
  const lon = normalizeDegrees(siderealLongitude);
  const rasi = Math.floor(lon / 30) % 12;
  const deg = lon % 30;
  const dispositor = RASIS[rasi].lord;
  const base = { planet, rasi, dispositor };

  const ex = EXALTATION[planet];
  if (ex && rasi === ex.rasi) {
    return { ...base, dignity: 'exalted', dignityName: DIGNITY_NAMES.exalted,
      reason: `${planet} occupies its exaltation sign ${RASIS[rasi].name.en}` };
  }
  const deb = debilitationRasi(planet);
  if (deb !== null && rasi === deb) {
    return { ...base, dignity: 'debilitated', dignityName: DIGNITY_NAMES.debilitated,
      reason: `${planet} occupies its debilitation sign ${RASIS[rasi].name.en}` };
  }
  const mt = MOOLATRIKONA[planet];
  if (mt && rasi === mt.rasi && deg >= mt.from && deg < mt.to) {
    return { ...base, dignity: 'moolatrikona', dignityName: DIGNITY_NAMES.moolatrikona,
      reason: `${planet} in its moolatrikona portion of ${RASIS[rasi].name.en} (${mt.from}°-${mt.to}°)` };
  }
  if (OWN_SIGNS[planet].includes(rasi)) {
    return { ...base, dignity: 'own', dignityName: DIGNITY_NAMES.own,
      reason: `${planet} occupies its own sign ${RASIS[rasi].name.en}` };
  }
  // Compound relation with the dispositor. Temporal part uses the
  // dispositor's current placement relative to the graha.
  const dispositorPos = allPlanets.find((p) => p.id === dispositor);
  const natural = naturalRelation(planet, dispositor);
  const temporal = dispositorPos ? temporalRelation(rasi, dispositorPos.rasi) : 'enemy';
  const dignity = compoundRelation(natural, temporal);
  return { ...base, dignity, dignityName: DIGNITY_NAMES[dignity],
    reason: `sign lord ${dispositor} is a natural ${natural} and temporal ${temporal} `
      + `=> compound ${dignity.replace('_', ' ')}` };
}

/** Uccha bala: 1 at the exact exaltation point, 0 at the exact debilitation point. */
export function ucchaBala(planet: GrahaId, siderealLongitude: number): number {
  const ex = EXALTATION[planet];
  if (!ex) return 0.5;
  const distFromNeecha = angularSeparation(siderealLongitude, ex.longitude + 180);
  return distFromNeecha / 180;
}

export interface CombustionResult {
  combust: boolean;
  separation: number;
  orb: number;
}

/** Asta (combustion): within the classical orb of the Sun. */
export function isCombust(planet: PlanetId, planets: PlanetPosition[]): CombustionResult {
  const orbs = COMBUSTION_ORB[planet as GrahaId];
  const sun = planets.find((p) => p.id === 'sun');
  if (!orbs || !sun || planet === 'sun') return { combust: false, separation: NaN, orb: 0 };
  const me = planets.find((p) => p.id === planet);
  if (!me) return { combust: false, separation: NaN, orb: 0 };
  const separation = angularSeparation(me.siderealLongitude, sun.siderealLongitude);
  const orb = me.retrograde ? orbs.retrograde : orbs.direct;
  return { combust: separation <= orb, separation, orb };
}

export interface PlanetWar {
  planets: [GrahaId, GrahaId];
  winner: GrahaId;
  loser: GrahaId;
  separation: number;
}

const WAR_CAPABLE: GrahaId[] = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];

/**
 * Graha yuddha: two tara grahas within 1° of longitude. Winner = the one with
 * the more northern ecliptic latitude (the common siddhantic convention;
 * some schools hold that Venus always wins — we follow the latitude rule).
 */
export function planetaryWars(planets: PlanetPosition[]): PlanetWar[] {
  const wars: PlanetWar[] = [];
  const combatants = planets.filter((p) => WAR_CAPABLE.includes(p.id as GrahaId));
  for (let i = 0; i < combatants.length; i++) {
    for (let j = i + 1; j < combatants.length; j++) {
      const a = combatants[i];
      const b = combatants[j];
      const sep = angularSeparation(a.siderealLongitude, b.siderealLongitude);
      if (sep <= 1) {
        const aWins = a.latitude >= b.latitude;
        wars.push({
          planets: [a.id as GrahaId, b.id as GrahaId],
          winner: (aWins ? a.id : b.id) as GrahaId,
          loser: (aWins ? b.id : a.id) as GrahaId,
          separation: sep,
        });
      }
    }
  }
  return wars;
}

/** Rasis (0..11) receiving the graha's full drishti from `fromRasi`. */
export function aspectedRasis(planet: GrahaId, fromRasi: number): number[] {
  return GRAHA_DRISHTI[planet].map((count) => (fromRasi + count - 1) % 12);
}

export interface AspectHit {
  from: GrahaId;
  drishti: number;
}

/** Which grahas aspect a given rasi. */
export function aspectsOnRasi(rasi: number, planets: PlanetPosition[]): AspectHit[] {
  const hits: AspectHit[] = [];
  for (const p of planets) {
    if (!GRAHAS.includes(p.id as GrahaId)) continue;
    for (const count of GRAHA_DRISHTI[p.id as GrahaId]) {
      if ((p.rasi + count - 1) % 12 === rasi) hits.push({ from: p.id as GrahaId, drishti: count });
    }
  }
  return hits;
}

/** Which grahas aspect a given planet (by its occupied rasi; excludes itself). */
export function aspectsOnPlanet(target: PlanetId, planets: PlanetPosition[]): AspectHit[] {
  const t = planets.find((p) => p.id === target);
  if (!t) return [];
  return aspectsOnRasi(t.rasi, planets).filter((h) => h.from !== target);
}

/** Groups of 2+ grahas sharing a rasi. */
export function conjunctions(planets: PlanetPosition[]): { rasi: number; planets: GrahaId[] }[] {
  const byRasi = new Map<number, GrahaId[]>();
  for (const p of planets) {
    if (!GRAHAS.includes(p.id as GrahaId)) continue;
    byRasi.set(p.rasi, [...(byRasi.get(p.rasi) ?? []), p.id as GrahaId]);
  }
  return [...byRasi.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([rasi, ids]) => ({ rasi, planets: ids }))
    .sort((a, b) => a.rasi - b.rasi);
}

/**
 * Natural benefic status with the classical conditions:
 * Jupiter/Venus always benefic; waxing Moon benefic (Sun->Moon elongation
 * < 180°), waning malefic; Mercury benefic unless sharing a sign with a
 * natural malefic; Sun/Mars/Saturn/Rahu/Ketu malefic.
 */
export function isNaturalBenefic(planet: GrahaId, planets: PlanetPosition[]): boolean {
  if (planet === 'jupiter' || planet === 'venus') return true;
  if (planet === 'moon') {
    const sun = planets.find((p) => p.id === 'sun');
    const moon = planets.find((p) => p.id === 'moon');
    if (!sun || !moon) return true;
    return normalizeDegrees(moon.siderealLongitude - sun.siderealLongitude) < 180;
  }
  if (planet === 'mercury') {
    const mercury = planets.find((p) => p.id === 'mercury');
    if (!mercury) return true;
    const malefics: GrahaId[] = ['sun', 'mars', 'saturn', 'rahu', 'ketu'];
    const withMalefic = planets.some(
      (p) => p.rasi === mercury.rasi && p.id !== 'mercury' && malefics.includes(p.id as GrahaId),
    );
    if (withMalefic) return false;
    // waning Moon with Mercury also taints it
    const moonBenefic = isNaturalBenefic('moon', planets);
    const moonWith = planets.some((p) => p.id === 'moon' && p.rasi === mercury.rasi);
    return !(moonWith && !moonBenefic);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Composite strength report
// ---------------------------------------------------------------------------

const DIGNITY_BASE: Record<Dignity, number> = {
  exalted: 95, moolatrikona: 85, own: 80, great_friend: 70, friend: 60,
  neutral: 50, enemy: 35, great_enemy: 25, debilitated: 10,
};

export interface StrengthComponent {
  label: string;
  points: number;
}

export interface PlanetStrengthReport {
  planet: GrahaId;
  planetName: LocalizedName;
  dignity: DignityResult;
  ucchaBala: number;
  combustion: CombustionResult;
  retrograde: boolean;
  warLoss: boolean;
  benefic: boolean;
  components: StrengthComponent[];
  /** 0..100 composite. */
  score: number;
}

/**
 * Documented composite ("shadbala-lite"):
 *   0.55 x dignity base + 25 x uccha bala
 *   + 8 retrograde cheshta bonus (tara grahas only)
 *   + 5 own-nakshatra bonus - 15 combustion - 10 war loss, clamped to [0,100].
 */
export function planetStrengthReport(planet: GrahaId, chart: RasiChart): Explained<PlanetStrengthReport> {
  const pos = chart.planets.find((p) => p.id === planet);
  if (!pos) throw new RangeError(`planet ${planet} not present in chart`);
  const dignity = planetDignity(planet, pos.siderealLongitude, chart.planets);
  const uccha = ucchaBala(planet, pos.siderealLongitude);
  const combustion = isCombust(planet, chart.planets);
  const wars = planetaryWars(chart.planets);
  const warLoss = wars.some((w) => w.loser === planet);
  const cheshtaEligible = WAR_CAPABLE.includes(planet);

  const components: StrengthComponent[] = [
    { label: `dignity ${dignity.dignity} (base)`, points: 0.55 * DIGNITY_BASE[dignity.dignity] },
    { label: 'uccha bala (distance from debilitation point)', points: 25 * uccha },
  ];
  if (pos.retrograde && cheshtaEligible) components.push({ label: 'retrograde cheshta bala', points: 8 });
  if (pos.nakshatra.lord === planet) components.push({ label: 'own nakshatra', points: 5 });
  if (combustion.combust) components.push({ label: `combust (${combustion.separation.toFixed(1)}° from Sun)`, points: -15 });
  if (warLoss) components.push({ label: 'lost planetary war', points: -10 });

  const score = Math.max(0, Math.min(100, components.reduce((s, c) => s + c.points, 0)));
  const benefic = isNaturalBenefic(planet, chart.planets);

  const explanation: Explanation = {
    method: 'Composite of dignity (panchadha maitri with the dispositor), linear uccha bala, '
      + 'retrograde cheshta, own-nakshatra bonus, combustion and graha-yuddha penalties. '
      + components.map((c) => `${c.label}: ${c.points >= 0 ? '+' : ''}${c.points.toFixed(1)}`).join('; '),
    meaning: score >= 70
      ? `${PLANET_NAMES[planet].en} is strong and delivers its significations confidently.`
      : score >= 45
        ? `${PLANET_NAMES[planet].en} is of middling strength; results come with effort.`
        : `${PLANET_NAMES[planet].en} is weak or afflicted; its significations need support (see remedies).`,
    factors: [dignity.reason,
      `uccha bala ${(uccha * 100).toFixed(0)}%`,
      combustion.combust ? 'combust' : 'not combust',
      pos.retrograde ? 'retrograde' : 'direct',
      warLoss ? 'defeated in graha yuddha' : 'no war loss',
      benefic ? 'natural benefic (in this chart)' : 'natural malefic (in this chart)'],
    confidence: 0.9,
  };
  return {
    value: {
      planet, planetName: PLANET_NAMES[planet], dignity, ucchaBala: uccha,
      combustion, retrograde: pos.retrograde, warLoss, benefic, components, score,
    },
    explanation,
  };
}

/** Strength reports for all nine grahas present in the chart. */
export function computeAllStrengths(chart: RasiChart): Record<GrahaId, Explained<PlanetStrengthReport>> {
  const out = {} as Record<GrahaId, Explained<PlanetStrengthReport>>;
  for (const g of GRAHAS) {
    if (chart.planets.some((p) => p.id === g)) out[g] = planetStrengthReport(g, chart);
  }
  return out;
}
