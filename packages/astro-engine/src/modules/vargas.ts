/**
 * Shodasavarga — the 16 divisional charts (D1..D60) per BPHS chapter 6.
 *
 * Generic engine
 * --------------
 * For an equal-division varga of divisor N, a sidereal longitude L maps to:
 *   rasi        = floor(L / 30),   deg = L mod 30
 *   part index  i = floor(deg * N / 30)          (0 .. N-1)
 *   varga rasi  = classical counting rule of the varga applied to (rasi, i)
 *   varga degrees = (deg * N) mod 30             (part scaled to a full sign)
 * D30 (trimsamsa) uses five UNEQUAL bands per parity; degrees within a band
 * are scaled linearly to 30°.
 *
 * All functions are pure and deterministic; no clocks are read.
 */
import {
  PLANET_NAMES, RASIS, degreesInRasi, normalizeDegrees, rasiOf,
} from '../core/constants.js';
import { VARGA_IDS, VARGA_INFO } from './vargas-data.js';
import type {
  DivisionalChart, Explained, Explanation, GrahaId, LocalizedName,
  PlanetId, RasiChart, VargaId, VargaPlacement,
} from '../core/types.js';

export { VARGA_IDS, VARGA_INFO } from './vargas-data.js';
export type { VargaInfo } from './vargas-data.js';

export const LAGNA_NAME: LocalizedName = { en: 'Lagna (Ascendant)', ta: 'லக்னம்' };

// ---------------------------------------------------------------------------
// Counting-start tables (0-based rasi indices)
// ---------------------------------------------------------------------------

type Quality = 'chara' | 'sthira' | 'ubhaya';
type Element = 'fire' | 'earth' | 'air' | 'water';

/** D16 & D45: chara from Mesham, sthira from Simmam, ubhaya from Dhanusu. */
const QUALITY_START_D16_D45: Record<Quality, number> = { chara: 0, sthira: 4, ubhaya: 8 };
/** D20: chara from Mesham, sthira from Dhanusu, ubhaya from Simmam. */
const QUALITY_START_D20: Record<Quality, number> = { chara: 0, sthira: 8, ubhaya: 4 };
/** D27: fiery from Mesham, earthy from Kadagam, airy from Thulam, watery from Magaram. */
const ELEMENT_START_D27: Record<Element, number> = { fire: 0, earth: 3, air: 6, water: 9 };
/** D9 by element: fire from Mesham, earth from Magaram, air from Thulam, water from Kadagam. */
const ELEMENT_START_NAVAMSA: Record<Element, number> = { fire: 0, earth: 9, air: 6, water: 3 };

// ---------------------------------------------------------------------------
// Trimsamsa (D30) bands
// ---------------------------------------------------------------------------

export interface TrimsamsaBand {
  /** Degrees within the sign, [from, to). */
  from: number;
  to: number;
  /** Target rasi (a sign owned by the band's lord). */
  rasi: number;
  lord: GrahaId;
}

export const TRIMSAMSA_BANDS_ODD: readonly TrimsamsaBand[] = [
  { from: 0,  to: 5,  rasi: 0,  lord: 'mars' },     // Mesham
  { from: 5,  to: 10, rasi: 10, lord: 'saturn' },   // Kumbam
  { from: 10, to: 18, rasi: 8,  lord: 'jupiter' },  // Dhanusu
  { from: 18, to: 25, rasi: 2,  lord: 'mercury' },  // Mithunam
  { from: 25, to: 30, rasi: 6,  lord: 'venus' },    // Thulam
] as const;

export const TRIMSAMSA_BANDS_EVEN: readonly TrimsamsaBand[] = [
  { from: 0,  to: 5,  rasi: 1,  lord: 'venus' },    // Rishabam
  { from: 5,  to: 12, rasi: 5,  lord: 'mercury' },  // Kanni
  { from: 12, to: 20, rasi: 11, lord: 'jupiter' },  // Meenam
  { from: 20, to: 25, rasi: 9,  lord: 'saturn' },   // Magaram
  { from: 25, to: 30, rasi: 7,  lord: 'mars' },     // Viruchigam
] as const;

function trimsamsaPlacement(rasi: number, deg: number): VargaPlacement {
  const bands = RASIS[rasi].odd ? TRIMSAMSA_BANDS_ODD : TRIMSAMSA_BANDS_EVEN;
  const band = bands.find((b) => deg >= b.from && deg < b.to) ?? bands[bands.length - 1];
  return {
    rasi: band.rasi,
    degreesInRasi: ((deg - band.from) / (band.to - band.from)) * 30,
  };
}

// ---------------------------------------------------------------------------
// Navamsa — both classical formulations (they are provably identical)
// ---------------------------------------------------------------------------

/** Navamsa counting start by sign quality: chara = itself, sthira = 9th, ubhaya = 5th. */
export function navamsaStartRasi(rasi: number): number {
  const q = RASIS[rasi].quality;
  return q === 'chara' ? rasi : q === 'sthira' ? (rasi + 8) % 12 : (rasi + 4) % 12;
}

/** i = amsa index for an equal division of N parts, clamped for FP safety. */
function amsaIndex(deg: number, n: number): number {
  return Math.min(n - 1, Math.floor((deg * n) / 30));
}

/** D9 rasi via the quality rule (chara from itself, sthira from 9th, ubhaya from 5th). */
export function navamsaRasiFromQuality(siderealLongitude: number): number {
  const lon = normalizeDegrees(siderealLongitude);
  return (navamsaStartRasi(rasiOf(lon)) + amsaIndex(degreesInRasi(lon), 9)) % 12;
}

/** D9 rasi via the element rule (fire->Mesham, earth->Magaram, air->Thulam, water->Kadagam). */
export function navamsaRasiFromElement(siderealLongitude: number): number {
  const lon = normalizeDegrees(siderealLongitude);
  const start = ELEMENT_START_NAVAMSA[RASIS[rasiOf(lon)].element];
  return (start + amsaIndex(degreesInRasi(lon), 9)) % 12;
}

// ---------------------------------------------------------------------------
// Generic varga placement
// ---------------------------------------------------------------------------

/** Target rasi for equal-division vargas, from the source rasi and part index i. */
function targetRasi(varga: VargaId, rasi: number, i: number): number {
  const info = RASIS[rasi];
  switch (varga) {
    case 'D1':  return rasi;
    // Odd: first hora Sun (Simmam), second Moon (Kadagam); even signs reversed.
    case 'D2':  return (i === 0) === info.odd ? 4 : 3;
    case 'D3':  return (rasi + 4 * i) % 12;
    case 'D4':  return (rasi + 3 * i) % 12;
    case 'D7':  return ((info.odd ? rasi : rasi + 6) + i) % 12;
    case 'D9':  return (navamsaStartRasi(rasi) + i) % 12;
    case 'D10': return ((info.odd ? rasi : rasi + 8) + i) % 12;
    case 'D12': return (rasi + i) % 12;
    case 'D16': return (QUALITY_START_D16_D45[info.quality] + i) % 12;
    case 'D20': return (QUALITY_START_D20[info.quality] + i) % 12;
    case 'D24': return ((info.odd ? 4 : 3) + i) % 12;
    case 'D27': return (ELEMENT_START_D27[info.element] + i) % 12;
    case 'D40': return ((info.odd ? 0 : 6) + i) % 12;
    case 'D45': return (QUALITY_START_D16_D45[info.quality] + i) % 12;
    case 'D60': return (rasi + i) % 12;
    default:
      throw new RangeError(`no equal-division rule for varga '${varga}'`);
  }
}

/**
 * Map a sidereal longitude into a divisional chart position (rasi + degrees
 * within the varga sign, [0,30)). Pure BPHS arithmetic; see the module header.
 */
export function vargaPlacement(siderealLongitude: number, varga: VargaId): VargaPlacement {
  if (!Number.isFinite(siderealLongitude)) {
    throw new RangeError(`siderealLongitude must be a finite number, got ${siderealLongitude}`);
  }
  const info = VARGA_INFO[varga];
  if (!info) throw new RangeError(`unknown varga '${String(varga)}'`);
  const lon = normalizeDegrees(siderealLongitude);
  const rasi = rasiOf(lon);
  const deg = degreesInRasi(lon);
  if (varga === 'D30') return trimsamsaPlacement(rasi, deg);
  const n = info.divisor;
  return {
    rasi: targetRasi(varga, rasi, amsaIndex(deg, n)),
    degreesInRasi: (deg * n) % 30,
  };
}

// ---------------------------------------------------------------------------
// Full-chart computation
// ---------------------------------------------------------------------------

/** Compute one divisional chart (ascendant + all planets) from a D1 rasi chart. */
export function computeVarga(chart: RasiChart, varga: VargaId): Explained<DivisionalChart> {
  const info = VARGA_INFO[varga];
  if (!info) throw new RangeError(`unknown varga '${String(varga)}'`);
  const ascendant = vargaPlacement(chart.ascendant.siderealLongitude, varga);
  const planets = {} as Record<PlanetId, VargaPlacement>;
  const occupants: Record<number, PlanetId[]> = {};
  for (let r = 0; r < 12; r++) occupants[r] = [];
  for (const p of chart.planets) {
    const place = vargaPlacement(p.siderealLongitude, varga);
    planets[p.id] = place;
    occupants[place.rasi].push(p.id);
  }
  const explanation: Explanation = {
    method: `${info.name.en} (${info.name.ta}) — ${info.rule} `
      + 'Longitude within each part is scaled to a full 30° sign.',
    meaning: `${info.signification.en} (${info.signification.ta}).`,
    factors: [
      `Divisions per rasi: ${info.divisor}${varga === 'D30' ? ' (unequal bands)' : ''}`,
      `${LAGNA_NAME.en}: ${RASIS[ascendant.rasi].name.en} (${RASIS[ascendant.rasi].name.ta})`,
      ...chart.planets.map(
        (p) => `${PLANET_NAMES[p.id].en}: ${RASIS[planets[p.id].rasi].name.en}`,
      ),
    ],
    confidence: 1,
  };
  return {
    value: { varga, signification: info.signification.en, ascendant, planets, occupants },
    explanation,
  };
}

// ---------------------------------------------------------------------------
// Vargottama
// ---------------------------------------------------------------------------

/**
 * A body is vargottama when it occupies the same rasi in D1 and D9 —
 * classically it then gives results as strong as being in its own sign.
 */
export function isVargottama(position: { siderealLongitude: number }): boolean {
  const lon = normalizeDegrees(position.siderealLongitude);
  return rasiOf(lon) === vargaPlacement(lon, 'D9').rasi;
}

export interface VargottamaEntry {
  id: PlanetId | 'lagna';
  name: LocalizedName;
  /** The shared D1 = D9 rasi. */
  rasi: number;
  rasiName: LocalizedName;
}

/** All vargottama bodies of a chart (lagna first, then planets in chart order). */
export function vargottamaPlanets(chart: RasiChart): Explained<VargottamaEntry[]> {
  const entries: VargottamaEntry[] = [];
  if (isVargottama(chart.ascendant)) {
    const r = chart.ascendant.rasi;
    entries.push({ id: 'lagna', name: LAGNA_NAME, rasi: r, rasiName: RASIS[r].name });
  }
  for (const p of chart.planets) {
    if (isVargottama(p)) {
      entries.push({ id: p.id, name: PLANET_NAMES[p.id], rasi: p.rasi, rasiName: RASIS[p.rasi].name });
    }
  }
  const explanation: Explanation = {
    method: 'Compared each body\'s D1 rasi with its D9 (navamsa) rasi; vargottama means '
      + 'both are the same sign. Navamsa: nine 3°20\' parts, chara signs counting from '
      + 'themselves, sthira from the 9th, ubhaya from the 5th.',
    meaning: 'A vargottama graha gains stability and strength, acting almost as if in '
      + 'its own sign — its promises tend to hold firmly.',
    factors: entries.length > 0
      ? entries.map((e) => `${e.name.en} vargottama in ${e.rasiName.en} (${e.rasiName.ta})`)
      : ['No vargottama bodies in this chart'],
    confidence: 1,
  };
  return { value: entries, explanation };
}

// ---------------------------------------------------------------------------
// All 16 vargas
// ---------------------------------------------------------------------------

export interface VargaSet {
  /** All 16 divisional charts keyed by varga id. */
  charts: Record<VargaId, DivisionalChart>;
  /** Bodies occupying the same rasi in D1 and D9. */
  vargottama: VargottamaEntry[];
}

/** Compute the complete shodasavarga (all 16 divisional charts) plus vargottama list. */
export function computeAllVargas(chart: RasiChart): Explained<VargaSet> {
  const charts = {} as Record<VargaId, DivisionalChart>;
  for (const id of VARGA_IDS) charts[id] = computeVarga(chart, id).value;
  const vargottama = vargottamaPlanets(chart).value;
  const explanation: Explanation = {
    method: 'Computed the 16 shodasavarga charts of BPHS. For divisor N: part index '
      + 'i = floor(degrees-in-sign x N / 30); the target sign follows each varga\'s '
      + 'classical counting rule (odd/even, chara/sthira/ubhaya or element based); '
      + 'D30 uses five unequal planetary bands. Degrees are rescaled to 30° per sign.',
    meaning: 'Each divisional chart refines one life area (D9 marriage/dharma, D10 career, '
      + 'D7 children, D2 wealth, D12 parents, D30 misfortunes, D60 past karma, ...); '
      + 'placements strong across many vargas give durable results.',
    factors: [
      `Vargas computed: ${VARGA_IDS.join(', ')}`,
      ...VARGA_IDS.map((id) => `${id} — ${VARGA_INFO[id].name.en}: ${VARGA_INFO[id].signification.en}`),
      vargottama.length > 0
        ? `Vargottama: ${vargottama.map((e) => e.name.en).join(', ')}`
        : 'Vargottama: none',
    ],
    confidence: 1,
  };
  return { value: { charts, vargottama }, explanation };
}
