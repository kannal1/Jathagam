/**
 * Classification tables for the 10 Tamil poruthams.
 * All arrays use 0-based nakshatra indices (0 = Ashwini/அசுவினி .. 26 = Revathi).
 */
import type { LocalizedName } from '../../core/types.js';

export type Gana = 'deva' | 'manushya' | 'rakshasa';

export const GANA_OF: Gana[] = (() => {
  const out = new Array<Gana>(27);
  for (const i of [0, 4, 6, 7, 12, 14, 16, 21, 26]) out[i] = 'deva';
  for (const i of [1, 3, 5, 10, 11, 19, 20, 24, 25]) out[i] = 'manushya';
  for (const i of [2, 8, 9, 13, 15, 17, 18, 22, 23]) out[i] = 'rakshasa';
  return out;
})();

export const GANA_NAMES: Record<Gana, LocalizedName> = {
  deva:     { en: 'Deva (divine)',      ta: 'தேவ கணம்' },
  manushya: { en: 'Manushya (human)',   ta: 'மனித கணம்' },
  rakshasa: { en: 'Rakshasa (asura)',   ta: 'ராட்சத கணம்' },
};

/** Gana score matrix [bride][groom] in 0..1. */
export const GANA_SCORE: Record<Gana, Record<Gana, number>> = {
  deva:     { deva: 1, manushya: 0.5, rakshasa: 0 },
  manushya: { deva: 1, manushya: 1,   rakshasa: 0 },
  rakshasa: { deva: 0, manushya: 0.5, rakshasa: 1 },
};

export type Nadi = 'aadi' | 'madhya' | 'antya';

export const NADI_OF: Nadi[] = (() => {
  const out = new Array<Nadi>(27);
  for (const i of [0, 5, 6, 11, 12, 17, 18, 23, 24]) out[i] = 'aadi';
  for (const i of [1, 4, 7, 10, 13, 16, 19, 22, 25]) out[i] = 'madhya';
  for (const i of [2, 3, 8, 9, 14, 15, 20, 21, 26]) out[i] = 'antya';
  return out;
})();

export const NADI_NAMES: Record<Nadi, LocalizedName> = {
  aadi:   { en: 'Aadi (vata)',     ta: 'ஆதி நாடி' },
  madhya: { en: 'Madhya (pitta)',  ta: 'மத்திய நாடி' },
  antya:  { en: 'Antya (kapha)',   ta: 'அந்திய நாடி' },
};

export type Rajju = 'sirasu' | 'kandam' | 'udharam' | 'thodai' | 'paadham';

export const RAJJU_OF: Rajju[] = (() => {
  const out = new Array<Rajju>(27);
  for (const i of [4, 13, 22]) out[i] = 'sirasu';
  for (const i of [3, 5, 12, 14, 21, 23]) out[i] = 'kandam';
  for (const i of [2, 6, 11, 15, 20, 24]) out[i] = 'udharam';
  for (const i of [1, 7, 10, 16, 19, 25]) out[i] = 'thodai';
  for (const i of [0, 8, 9, 17, 18, 26]) out[i] = 'paadham';
  return out;
})();

export const RAJJU_NAMES: Record<Rajju, LocalizedName> = {
  sirasu:  { en: 'Sirasu (head)',    ta: 'சிரசு ரஜ்ஜு' },
  kandam:  { en: 'Kandam (neck)',    ta: 'கண்ட ரஜ்ஜு' },
  udharam: { en: 'Udharam (belly)',  ta: 'உதர ரஜ்ஜு' },
  thodai:  { en: 'Thodai (thigh)',   ta: 'தொடை ரஜ்ஜு' },
  paadham: { en: 'Paadham (feet)',   ta: 'பாத ரஜ்ஜு' },
};

/** Traditional severity of same-rajju match (sirasu gravest). */
export const RAJJU_SEVERITY: Record<Rajju, number> = {
  sirasu: 1.0, kandam: 0.85, udharam: 0.7, thodai: 0.55, paadham: 0.4,
};

export type Yoni =
  | 'horse' | 'elephant' | 'goat' | 'serpent' | 'dog' | 'cat' | 'rat' | 'cow'
  | 'buffalo' | 'tiger' | 'deer' | 'monkey' | 'mongoose' | 'lion';

export const YONI_OF: Yoni[] = [
  'horse', 'elephant', 'goat', 'serpent', 'serpent', 'dog', 'cat', 'goat', 'cat',
  'rat', 'rat', 'cow', 'buffalo', 'tiger', 'buffalo', 'tiger', 'deer', 'deer',
  'dog', 'monkey', 'mongoose', 'monkey', 'lion', 'horse', 'lion', 'cow', 'elephant',
];

export const YONI_NAMES: Record<Yoni, LocalizedName> = {
  horse:    { en: 'Horse',    ta: 'குதிரை' },
  elephant: { en: 'Elephant', ta: 'யானை' },
  goat:     { en: 'Goat',     ta: 'ஆடு' },
  serpent:  { en: 'Serpent',  ta: 'பாம்பு' },
  dog:      { en: 'Dog',      ta: 'நாய்' },
  cat:      { en: 'Cat',      ta: 'பூனை' },
  rat:      { en: 'Rat',      ta: 'எலி' },
  cow:      { en: 'Cow',      ta: 'பசு' },
  buffalo:  { en: 'Buffalo',  ta: 'எருமை' },
  tiger:    { en: 'Tiger',    ta: 'புலி' },
  deer:     { en: 'Deer',     ta: 'மான்' },
  monkey:   { en: 'Monkey',   ta: 'குரங்கு' },
  mongoose: { en: 'Mongoose', ta: 'கீரி' },
  lion:     { en: 'Lion',     ta: 'சிங்கம்' },
};

/** Mutually inimical yoni pairs. */
export const YONI_ENEMIES: [Yoni, Yoni][] = [
  ['cow', 'tiger'], ['horse', 'buffalo'], ['elephant', 'lion'],
  ['dog', 'deer'], ['serpent', 'mongoose'], ['cat', 'rat'], ['goat', 'monkey'],
];

export function yoniScore(a: Yoni, b: Yoni): number {
  if (a === b) return 1;
  if (YONI_ENEMIES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return 0;
  return 0.5;
}

/** Vedha (mutually afflicting) nakshatra pairs. */
export const VEDHA_PAIRS: [number, number][] = [
  [0, 17], [1, 16], [2, 15], [3, 14], [4, 22], [5, 21], [6, 20],
  [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
];

export function isVedha(a: number, b: number): boolean {
  return VEDHA_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/**
 * Vasya: signs magnetically drawn to a given rasi (classical table).
 * Mesham->Simmam,Viruchigam; Rishabam->Kadagam,Thulam; Mithunam->Kanni;
 * Kadagam->Viruchigam,Dhanusu; Simmam->Thulam; Kanni->Mithunam,Meenam;
 * Thulam->Kanni,Magaram; Viruchigam->Kadagam; Dhanusu->Meenam;
 * Magaram->Mesham,Kumbam; Kumbam->Mesham; Meenam->Magaram.
 */
export const VASYA_OF: number[][] = [
  [4, 7], [3, 6], [5], [7, 8], [6], [2, 11], [5, 9], [3], [11], [0, 10], [0], [9],
];

/** Mahendra counts (bride -> groom inclusive). */
export const MAHENDRA_COUNTS = [4, 7, 10, 13, 16, 19, 22, 25];
