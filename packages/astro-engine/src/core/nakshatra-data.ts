/**
 * The 27 nakshatras with Tamil names and Vimshottari lords.
 * Span of each nakshatra = 13°20' of sidereal longitude, starting at 0° Mesham (Ashwini).
 */
import { NAKSHATRA_SPAN, PADA_SPAN, normalizeDegrees } from './constants.js';
import type { GrahaId, LocalizedName, NakshatraPosition } from './types.js';

export interface NakshatraInfo {
  index: number;
  name: LocalizedName;
  sanskrit: string;
  lord: GrahaId;
  /** Presiding deity (used by remedies + interpretation). */
  deity: string;
}

export const NAKSHATRAS: NakshatraInfo[] = [
  { index: 0,  name: { en: 'Ashwini',            ta: 'அசுவினி' },       sanskrit: 'Ashwini',            lord: 'ketu',    deity: 'Ashwini Kumaras' },
  { index: 1,  name: { en: 'Bharani',            ta: 'பரணி' },          sanskrit: 'Bharani',            lord: 'venus',   deity: 'Yama' },
  { index: 2,  name: { en: 'Karthigai',          ta: 'கார்த்திகை' },     sanskrit: 'Krittika',           lord: 'sun',     deity: 'Agni' },
  { index: 3,  name: { en: 'Rohini',             ta: 'ரோகிணி' },        sanskrit: 'Rohini',             lord: 'moon',    deity: 'Brahma' },
  { index: 4,  name: { en: 'Mrigasheersham',     ta: 'மிருகசீரிடம்' },   sanskrit: 'Mrigashira',         lord: 'mars',    deity: 'Soma' },
  { index: 5,  name: { en: 'Thiruvathirai',      ta: 'திருவாதிரை' },     sanskrit: 'Ardra',              lord: 'rahu',    deity: 'Rudra' },
  { index: 6,  name: { en: 'Punarpoosam',        ta: 'புனர்பூசம்' },     sanskrit: 'Punarvasu',          lord: 'jupiter', deity: 'Aditi' },
  { index: 7,  name: { en: 'Poosam',             ta: 'பூசம்' },          sanskrit: 'Pushya',             lord: 'saturn',  deity: 'Brihaspati' },
  { index: 8,  name: { en: 'Ayilyam',            ta: 'ஆயில்யம்' },       sanskrit: 'Ashlesha',           lord: 'mercury', deity: 'Nagas' },
  { index: 9,  name: { en: 'Magam',              ta: 'மகம்' },           sanskrit: 'Magha',              lord: 'ketu',    deity: 'Pitrs' },
  { index: 10, name: { en: 'Pooram',             ta: 'பூரம்' },          sanskrit: 'Purva Phalguni',     lord: 'venus',   deity: 'Bhaga' },
  { index: 11, name: { en: 'Uthiram',            ta: 'உத்திரம்' },       sanskrit: 'Uttara Phalguni',    lord: 'sun',     deity: 'Aryaman' },
  { index: 12, name: { en: 'Hastham',            ta: 'அஸ்தம்' },         sanskrit: 'Hasta',              lord: 'moon',    deity: 'Savitr' },
  { index: 13, name: { en: 'Chithirai',          ta: 'சித்திரை' },       sanskrit: 'Chitra',             lord: 'mars',    deity: 'Vishvakarma' },
  { index: 14, name: { en: 'Swathi',             ta: 'சுவாதி' },         sanskrit: 'Swati',              lord: 'rahu',    deity: 'Vayu' },
  { index: 15, name: { en: 'Visakam',            ta: 'விசாகம்' },        sanskrit: 'Vishakha',           lord: 'jupiter', deity: 'Indra-Agni' },
  { index: 16, name: { en: 'Anusham',            ta: 'அனுஷம்' },         sanskrit: 'Anuradha',           lord: 'saturn',  deity: 'Mitra' },
  { index: 17, name: { en: 'Kettai',             ta: 'கேட்டை' },         sanskrit: 'Jyeshtha',           lord: 'mercury', deity: 'Indra' },
  { index: 18, name: { en: 'Moolam',             ta: 'மூலம்' },          sanskrit: 'Mula',               lord: 'ketu',    deity: 'Nirriti' },
  { index: 19, name: { en: 'Pooradam',           ta: 'பூராடம்' },        sanskrit: 'Purva Ashadha',      lord: 'venus',   deity: 'Apas' },
  { index: 20, name: { en: 'Uthiradam',          ta: 'உத்திராடம்' },     sanskrit: 'Uttara Ashadha',     lord: 'sun',     deity: 'Vishvadevas' },
  { index: 21, name: { en: 'Thiruvonam',         ta: 'திருவோணம்' },      sanskrit: 'Shravana',           lord: 'moon',    deity: 'Vishnu' },
  { index: 22, name: { en: 'Avittam',            ta: 'அவிட்டம்' },       sanskrit: 'Dhanishta',          lord: 'mars',    deity: 'Vasus' },
  { index: 23, name: { en: 'Sathayam',           ta: 'சதயம்' },          sanskrit: 'Shatabhisha',        lord: 'rahu',    deity: 'Varuna' },
  { index: 24, name: { en: 'Poorattathi',        ta: 'பூரட்டாதி' },      sanskrit: 'Purva Bhadrapada',   lord: 'jupiter', deity: 'Aja Ekapada' },
  { index: 25, name: { en: 'Uthirattathi',       ta: 'உத்திரட்டாதி' },   sanskrit: 'Uttara Bhadrapada',  lord: 'saturn',  deity: 'Ahir Budhnya' },
  { index: 26, name: { en: 'Revathi',            ta: 'ரேவதி' },          sanskrit: 'Revati',             lord: 'mercury', deity: 'Pushan' },
];

/** Compute nakshatra, pada and traversal fraction from a sidereal longitude. */
export function nakshatraOf(siderealLongitude: number): NakshatraPosition {
  const lon = normalizeDegrees(siderealLongitude);
  const index = Math.min(26, Math.floor(lon / NAKSHATRA_SPAN));
  const within = lon - index * NAKSHATRA_SPAN;
  const pada = Math.min(4, Math.floor(within / PADA_SPAN) + 1);
  return {
    index,
    pada,
    lord: NAKSHATRAS[index].lord,
    fraction: within / NAKSHATRA_SPAN,
  };
}
