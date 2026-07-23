/**
 * Panchangam name tables (Tamil conventions).
 */
import type { GrahaId, LocalizedName } from '../../core/types.js';

/** Tithi names 1..15 within each paksha (15th differs: Pournami / Amavasai). */
export const TITHI_NAMES: LocalizedName[] = [
  { en: 'Prathamai',   ta: 'பிரதமை' },
  { en: 'Dvithiyai',   ta: 'துவிதியை' },
  { en: 'Thrithiyai',  ta: 'திருதியை' },
  { en: 'Chaturthi',   ta: 'சதுர்த்தி' },
  { en: 'Panchami',    ta: 'பஞ்சமி' },
  { en: 'Sashti',      ta: 'சஷ்டி' },
  { en: 'Saptami',     ta: 'சப்தமி' },
  { en: 'Ashtami',     ta: 'அஷ்டமி' },
  { en: 'Navami',      ta: 'நவமி' },
  { en: 'Dasami',      ta: 'தசமி' },
  { en: 'Ekadasi',     ta: 'ஏகாதசி' },
  { en: 'Dvadasi',     ta: 'துவாதசி' },
  { en: 'Thrayodasi',  ta: 'திரயோதசி' },
  { en: 'Chaturdasi',  ta: 'சதுர்த்தசி' },
  { en: 'Pournami',    ta: 'பௌர்ணமி' }, // replaced by Amavasai in krishna paksha
];

export const AMAVASAI: LocalizedName = { en: 'Amavasai', ta: 'அமாவாசை' };

export const PAKSHA_NAMES: Record<'shukla' | 'krishna', LocalizedName> = {
  shukla:  { en: 'Valarpirai (waxing)', ta: 'வளர்பிறை' },
  krishna: { en: 'Theipirai (waning)',  ta: 'தேய்பிறை' },
};

/** The 27 nithya yogas. */
export const NITHYA_YOGA_NAMES: LocalizedName[] = [
  { en: 'Vishkambha', ta: 'விஷ்கம்பம்' },
  { en: 'Priti',      ta: 'பிரீதி' },
  { en: 'Ayushman',   ta: 'ஆயுஷ்மான்' },
  { en: 'Saubhagya',  ta: 'சௌபாக்கியம்' },
  { en: 'Shobhana',   ta: 'சோபனம்' },
  { en: 'Atiganda',   ta: 'அதிகண்டம்' },
  { en: 'Sukarman',   ta: 'சுகர்மம்' },
  { en: 'Dhriti',     ta: 'திருதி' },
  { en: 'Shula',      ta: 'சூலம்' },
  { en: 'Ganda',      ta: 'கண்டம்' },
  { en: 'Vriddhi',    ta: 'விருத்தி' },
  { en: 'Dhruva',     ta: 'துருவம்' },
  { en: 'Vyaghata',   ta: 'வியாகாதம்' },
  { en: 'Harshana',   ta: 'ஹர்ஷணம்' },
  { en: 'Vajra',      ta: 'வஜ்ரம்' },
  { en: 'Siddhi',     ta: 'சித்தி' },
  { en: 'Vyatipata',  ta: 'வியதீபாதம்' },
  { en: 'Variyana',   ta: 'வரீயான்' },
  { en: 'Parigha',    ta: 'பரிகம்' },
  { en: 'Shiva',      ta: 'சிவம்' },
  { en: 'Siddha',     ta: 'சித்தம்' },
  { en: 'Sadhya',     ta: 'சாத்தியம்' },
  { en: 'Shubha',     ta: 'சுபம்' },
  { en: 'Shukla',     ta: 'சுக்லம்' },
  { en: 'Brahma',     ta: 'பிரம்மம்' },
  { en: 'Indra',      ta: 'இந்திரம்' },
  { en: 'Vaidhriti',  ta: 'வைதிருதி' },
];

/** Yogas traditionally treated as inauspicious. */
export const INAUSPICIOUS_YOGAS = new Set([5, 8, 9, 12, 14, 16, 18, 26]); // 0-based: Atiganda, Shula, Ganda, Vyaghata, Vajra, Vyatipata, Parigha, Vaidhriti

export const MOVABLE_KARANAS: LocalizedName[] = [
  { en: 'Bava',    ta: 'பவம்' },
  { en: 'Balava',  ta: 'பாலவம்' },
  { en: 'Kaulava', ta: 'கௌலவம்' },
  { en: 'Taitila', ta: 'தைதுலம்' },
  { en: 'Garija',  ta: 'கரசை' },
  { en: 'Vanija',  ta: 'வணிசம்' },
  { en: 'Vishti (Bhadra)', ta: 'விஷ்டி (பத்திரை)' },
];

export const FIXED_KARANAS: LocalizedName[] = [
  { en: 'Shakuni',     ta: 'சகுனி' },
  { en: 'Chatushpada', ta: 'சதுஷ்பாதம்' },
  { en: 'Naga',        ta: 'நாகவம்' },
  { en: 'Kimstughna',  ta: 'கிம்ஸ்துக்னம்' },
];

/**
 * Karana name for slot 0..59 (elongation / 6°).
 * Slot 0 = Kimstughna; 1..56 cycle the 7 movable karanas; 57 Shakuni,
 * 58 Chatushpada, 59 Naga.
 */
export function karanaName(slot: number): LocalizedName {
  if (slot === 0) return FIXED_KARANAS[3];
  if (slot === 57) return FIXED_KARANAS[0];
  if (slot === 58) return FIXED_KARANAS[1];
  if (slot === 59) return FIXED_KARANAS[2];
  return MOVABLE_KARANAS[(slot - 1) % 7];
}

/** Vishti (Bhadra) is the inauspicious movable karana. */
export function isVishti(slot: number): boolean {
  return slot >= 1 && slot <= 56 && (slot - 1) % 7 === 6;
}

/**
 * 1-based sunrise->sunset eighth-segments by weekday (Sun..Sat) for the three
 * inauspicious daily periods.
 */
export const RAHU_KALAM_SEGMENT = [8, 2, 7, 5, 6, 4, 3];
export const YAMAGANDAM_SEGMENT = [5, 4, 3, 2, 1, 7, 6];
export const KULIGAI_SEGMENT = [7, 6, 5, 4, 3, 2, 1];

/** Chaldean hora succession: each hora's lord is followed by this one. */
export const HORA_SUCCESSION: Record<GrahaId, GrahaId> = {
  sun: 'venus', venus: 'mercury', mercury: 'moon', moon: 'saturn',
  saturn: 'jupiter', jupiter: 'mars', mars: 'sun',
  rahu: 'sun', ketu: 'sun', // nodes never lead horas
};

export interface GowriInfo {
  name: LocalizedName;
  good: boolean;
}

/** The eight gowri periods in canonical cycle order. */
export const GOWRI_CYCLE: GowriInfo[] = [
  { name: { en: 'Uthi',    ta: 'உதி' },      good: true },
  { name: { en: 'Amirdha', ta: 'அமிர்தம்' },  good: true },
  { name: { en: 'Rogam',   ta: 'ரோகம்' },    good: false },
  { name: { en: 'Laabam',  ta: 'லாபம்' },    good: true },
  { name: { en: 'Dhanam',  ta: 'தனம்' },     good: true },
  { name: { en: 'Sugam',   ta: 'சுகம்' },    good: true },
  { name: { en: 'Soram',   ta: 'சோரம்' },    good: false },
  { name: { en: 'Visham',  ta: 'விஷம்' },    good: false },
];

/**
 * Daytime gowri starting index in GOWRI_CYCLE per weekday (Sun..Sat).
 * Convention: the cycle start advances one step per weekday (documented
 * cyclic scheme; regional printed panchangams occasionally differ by a step).
 */
export const GOWRI_DAY_START = [0, 1, 2, 3, 4, 5, 6];
