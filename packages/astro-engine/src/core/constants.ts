/**
 * Classical constant tables of Tamil/Vedic astrology.
 * Sources: Brihat Parashara Hora Shastra (BPHS), standard Tamil panchangam conventions.
 */
import type { GrahaId, LocalizedName, PlanetId } from './types.js';

export const GRAHAS: GrahaId[] = [
  'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu',
];

export const ALL_PLANETS: PlanetId[] = [
  'sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn',
  'rahu', 'ketu', 'uranus', 'neptune', 'pluto',
];

export const PLANET_NAMES: Record<PlanetId, LocalizedName> = {
  sun:     { en: 'Sun (Suriyan)',      ta: 'சூரியன்' },
  moon:    { en: 'Moon (Chandran)',    ta: 'சந்திரன்' },
  mars:    { en: 'Mars (Sevvai)',      ta: 'செவ்வாய்' },
  mercury: { en: 'Mercury (Budhan)',   ta: 'புதன்' },
  jupiter: { en: 'Jupiter (Guru)',     ta: 'குரு' },
  venus:   { en: 'Venus (Sukran)',     ta: 'சுக்கிரன்' },
  saturn:  { en: 'Saturn (Sani)',      ta: 'சனி' },
  rahu:    { en: 'Rahu',               ta: 'ராகு' },
  ketu:    { en: 'Ketu',               ta: 'கேது' },
  uranus:  { en: 'Uranus',             ta: 'யுரேனஸ்' },
  neptune: { en: 'Neptune',            ta: 'நெப்டியூன்' },
  pluto:   { en: 'Pluto',              ta: 'புளூட்டோ' },
};

export interface RasiInfo {
  index: number;
  name: LocalizedName;
  western: string;
  lord: GrahaId;
  element: 'fire' | 'earth' | 'air' | 'water';
  quality: 'chara' | 'sthira' | 'ubhaya'; // movable / fixed / dual
  gender: 'male' | 'female';
  /** true = odd sign (Mesham, Mithunam, ...) */
  odd: boolean;
}

export const RASIS: RasiInfo[] = [
  { index: 0,  name: { en: 'Mesham',     ta: 'மேஷம்' },      western: 'Aries',       lord: 'mars',    element: 'fire',  quality: 'chara',  gender: 'male',   odd: true },
  { index: 1,  name: { en: 'Rishabam',   ta: 'ரிஷபம்' },     western: 'Taurus',      lord: 'venus',   element: 'earth', quality: 'sthira', gender: 'female', odd: false },
  { index: 2,  name: { en: 'Mithunam',   ta: 'மிதுனம்' },     western: 'Gemini',      lord: 'mercury', element: 'air',   quality: 'ubhaya', gender: 'male',   odd: true },
  { index: 3,  name: { en: 'Kadagam',    ta: 'கடகம்' },      western: 'Cancer',      lord: 'moon',    element: 'water', quality: 'chara',  gender: 'female', odd: false },
  { index: 4,  name: { en: 'Simmam',     ta: 'சிம்மம்' },     western: 'Leo',         lord: 'sun',     element: 'fire',  quality: 'sthira', gender: 'male',   odd: true },
  { index: 5,  name: { en: 'Kanni',      ta: 'கன்னி' },      western: 'Virgo',       lord: 'mercury', element: 'earth', quality: 'ubhaya', gender: 'female', odd: false },
  { index: 6,  name: { en: 'Thulam',     ta: 'துலாம்' },      western: 'Libra',       lord: 'venus',   element: 'air',   quality: 'chara',  gender: 'male',   odd: true },
  { index: 7,  name: { en: 'Viruchigam', ta: 'விருச்சிகம்' },  western: 'Scorpio',     lord: 'mars',    element: 'water', quality: 'sthira', gender: 'female', odd: false },
  { index: 8,  name: { en: 'Dhanusu',    ta: 'தனுசு' },      western: 'Sagittarius', lord: 'jupiter', element: 'fire',  quality: 'ubhaya', gender: 'male',   odd: true },
  { index: 9,  name: { en: 'Magaram',    ta: 'மகரம்' },      western: 'Capricorn',   lord: 'saturn',  element: 'earth', quality: 'chara',  gender: 'female', odd: false },
  { index: 10, name: { en: 'Kumbam',     ta: 'கும்பம்' },     western: 'Aquarius',    lord: 'saturn',  element: 'air',   quality: 'sthira', gender: 'male',   odd: true },
  { index: 11, name: { en: 'Meenam',     ta: 'மீனம்' },      western: 'Pisces',      lord: 'jupiter', element: 'water', quality: 'ubhaya', gender: 'female', odd: false },
];

/** Vimshottari dasa order and durations (years). Total = 120. */
export const VIMSHOTTARI: { lord: GrahaId; years: number }[] = [
  { lord: 'ketu',    years: 7 },
  { lord: 'venus',   years: 20 },
  { lord: 'sun',     years: 6 },
  { lord: 'moon',    years: 10 },
  { lord: 'mars',    years: 7 },
  { lord: 'rahu',    years: 18 },
  { lord: 'jupiter', years: 16 },
  { lord: 'saturn',  years: 19 },
  { lord: 'mercury', years: 17 },
];

/** Exaltation (uccha) points: sidereal absolute longitude in degrees. */
export const EXALTATION: Partial<Record<GrahaId, { longitude: number; rasi: number }>> = {
  sun:     { longitude: 10,  rasi: 0 },  // 10° Mesham
  moon:    { longitude: 33,  rasi: 1 },  // 3° Rishabam
  mars:    { longitude: 298, rasi: 9 },  // 28° Magaram
  mercury: { longitude: 165, rasi: 5 },  // 15° Kanni
  jupiter: { longitude: 95,  rasi: 3 },  // 5° Kadagam
  venus:   { longitude: 357, rasi: 11 }, // 27° Meenam
  saturn:  { longitude: 200, rasi: 6 },  // 20° Thulam
  rahu:    { longitude: 50,  rasi: 1 },  // Rishabam (per common tradition)
  ketu:    { longitude: 230, rasi: 7 },  // Viruchigam
};

/** Debilitation (neecha) is always 180° from exaltation. */
export function debilitationRasi(graha: GrahaId): number | null {
  const ex = EXALTATION[graha];
  return ex ? (ex.rasi + 6) % 12 : null;
}

/** Own signs (swakshetra). */
export const OWN_SIGNS: Record<GrahaId, number[]> = {
  sun: [4], moon: [3], mars: [0, 7], mercury: [2, 5], jupiter: [8, 11],
  venus: [1, 6], saturn: [9, 10],
  // By common South Indian convention Rahu co-rules Kumbam, Ketu co-rules Viruchigam.
  rahu: [10], ketu: [7],
};

/** Moolatrikona: rasi and degree range within it. */
export const MOOLATRIKONA: Partial<Record<GrahaId, { rasi: number; from: number; to: number }>> = {
  sun:     { rasi: 4,  from: 0,  to: 20 },
  moon:    { rasi: 1,  from: 4,  to: 30 },
  mars:    { rasi: 0,  from: 0,  to: 12 },
  mercury: { rasi: 5,  from: 16, to: 20 },
  jupiter: { rasi: 8,  from: 0,  to: 10 },
  venus:   { rasi: 6,  from: 0,  to: 15 },
  saturn:  { rasi: 10, from: 0,  to: 20 },
};

/** Naisargika (natural) friendships per BPHS. */
export const NATURAL_FRIENDS: Record<GrahaId, GrahaId[]> = {
  sun:     ['moon', 'mars', 'jupiter'],
  moon:    ['sun', 'mercury'],
  mars:    ['sun', 'moon', 'jupiter'],
  mercury: ['sun', 'venus'],
  jupiter: ['sun', 'moon', 'mars'],
  venus:   ['mercury', 'saturn'],
  saturn:  ['mercury', 'venus'],
  rahu:    ['venus', 'saturn', 'mercury'],
  ketu:    ['mars', 'venus', 'saturn'],
};

export const NATURAL_ENEMIES: Record<GrahaId, GrahaId[]> = {
  sun:     ['venus', 'saturn'],
  moon:    [],
  mars:    ['mercury'],
  mercury: ['moon'],
  jupiter: ['mercury', 'venus'],
  venus:   ['sun', 'moon'],
  saturn:  ['sun', 'moon', 'mars'],
  rahu:    ['sun', 'moon', 'mars'],
  ketu:    ['sun', 'moon'],
};

/**
 * Special graha drishti (full aspects) counted in signs from the planet,
 * inclusive counting (7 = opposite sign). Every graha aspects the 7th.
 */
export const GRAHA_DRISHTI: Record<GrahaId, number[]> = {
  sun: [7], moon: [7], mercury: [7], venus: [7],
  mars: [4, 7, 8],
  jupiter: [5, 7, 9],
  saturn: [3, 7, 10],
  rahu: [5, 7, 9],
  ketu: [5, 7, 9],
};

/** Combustion orbs in degrees of separation from the Sun (BPHS values). */
export const COMBUSTION_ORB: Partial<Record<GrahaId, { direct: number; retrograde: number }>> = {
  moon:    { direct: 12, retrograde: 12 },
  mars:    { direct: 17, retrograde: 17 },
  mercury: { direct: 14, retrograde: 12 },
  jupiter: { direct: 11, retrograde: 11 },
  venus:   { direct: 10, retrograde: 8 },
  saturn:  { direct: 15, retrograde: 15 },
};

/** Weekday lords, 0 = Sunday. */
export const WEEKDAY_LORDS: GrahaId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

export const WEEKDAY_NAMES: LocalizedName[] = [
  { en: 'Sunday',    ta: 'ஞாயிறு' },
  { en: 'Monday',    ta: 'திங்கள்' },
  { en: 'Tuesday',   ta: 'செவ்வாய்' },
  { en: 'Wednesday', ta: 'புதன்' },
  { en: 'Thursday',  ta: 'வியாழன்' },
  { en: 'Friday',    ta: 'வெள்ளி' },
  { en: 'Saturday',  ta: 'சனி' },
];

/** Natural benefics/malefics (Moon/Mercury conditionality handled in dignity module). */
export const NATURAL_BENEFICS: GrahaId[] = ['jupiter', 'venus', 'mercury', 'moon'];
export const NATURAL_MALEFICS: GrahaId[] = ['sun', 'mars', 'saturn', 'rahu', 'ketu'];

export const NAKSHATRA_SPAN = 360 / 27;       // 13°20' = 13.333...
export const PADA_SPAN = NAKSHATRA_SPAN / 4;  // 3°20'

export function normalizeDegrees(deg: number): number {
  const d = deg % 360;
  return d < 0 ? d + 360 : d;
}

export function rasiOf(siderealLongitude: number): number {
  return Math.floor(normalizeDegrees(siderealLongitude) / 30) % 12;
}

export function degreesInRasi(siderealLongitude: number): number {
  return normalizeDegrees(siderealLongitude) % 30;
}

/** Count of signs from `fromRasi` to `toRasi`, inclusive (1..12). */
export function houseCountBetween(fromRasi: number, toRasi: number): number {
  return ((toRasi - fromRasi + 12) % 12) + 1;
}

/** Minimal angular separation between two longitudes, degrees [0,180]. */
export function angularSeparation(a: number, b: number): number {
  const d = Math.abs(normalizeDegrees(a) - normalizeDegrees(b)) % 360;
  return d > 180 ? 360 - d : d;
}
