/**
 * Static localized data for the 12 bhavas (houses): Tamil/English bhava names
 * and the standard karakatva (significations) per classical Tamil convention.
 */
import type { LocalizedName } from '../core/types.js';

/** Bhava names, index 0 = house 1 (lagna) ... index 11 = house 12. */
export const BHAVA_NAMES: LocalizedName[] = [
  { en: 'Lagna (Thanu Bhava)',    ta: 'லக்னம் (தனு பாவம்)' },
  { en: 'Dhana Bhava',            ta: 'தன ஸ்தானம்' },
  { en: 'Sahaja Bhava',           ta: 'சகோதர ஸ்தானம்' },
  { en: 'Sukha Bhava',            ta: 'சுக ஸ்தானம்' },
  { en: 'Putra Bhava',            ta: 'புத்திர ஸ்தானம்' },
  { en: 'Roga Bhava',             ta: 'ரோக ஸ்தானம்' },
  { en: 'Kalatra Bhava',          ta: 'களத்திர ஸ்தானம்' },
  { en: 'Ayul Bhava',             ta: 'ஆயுள் ஸ்தானம்' },
  { en: 'Bhagya Bhava',           ta: 'பாக்கிய ஸ்தானம்' },
  { en: 'Karma Bhava',            ta: 'கர்ம ஸ்தானம்' },
  { en: 'Labha Bhava',            ta: 'லாப ஸ்தானம்' },
  { en: 'Vyaya Bhava',            ta: 'விரய ஸ்தானம்' },
];

/**
 * Karakatva (standard significations) per house, index 0 = house 1.
 * Kept to the core classical set used by Tamil astrologers.
 */
export const HOUSE_SIGNIFICATIONS: LocalizedName[][] = [
  // 1 — self, body
  [
    { en: 'Self',                     ta: 'சுயம்' },
    { en: 'Body',                     ta: 'உடல்' },
  ],
  // 2 — wealth, family, speech
  [
    { en: 'Wealth',                   ta: 'செல்வம்' },
    { en: 'Family',                   ta: 'குடும்பம்' },
    { en: 'Speech',                   ta: 'வாக்கு' },
  ],
  // 3 — siblings, courage
  [
    { en: 'Siblings',                 ta: 'உடன்பிறப்புகள்' },
    { en: 'Courage',                  ta: 'தைரியம்' },
  ],
  // 4 — mother, home, vehicles, education-foundation
  [
    { en: 'Mother',                   ta: 'தாய்' },
    { en: 'Home',                     ta: 'வீடு' },
    { en: 'Vehicles',                 ta: 'வாகனங்கள்' },
    { en: 'Education (foundation)',   ta: 'கல்வி (அடிப்படை)' },
  ],
  // 5 — children, intellect, poorva punya
  [
    { en: 'Children',                 ta: 'குழந்தைகள்' },
    { en: 'Intellect',                ta: 'புத்தி' },
    { en: 'Poorva punya (past merit)', ta: 'பூர்வ புண்ணியம்' },
  ],
  // 6 — disease, debt, enemies
  [
    { en: 'Disease',                  ta: 'நோய்' },
    { en: 'Debt',                     ta: 'கடன்' },
    { en: 'Enemies',                  ta: 'எதிரிகள்' },
  ],
  // 7 — marriage, partnership
  [
    { en: 'Marriage',                 ta: 'திருமணம்' },
    { en: 'Partnership',              ta: 'கூட்டாண்மை' },
  ],
  // 8 — longevity, obstacles
  [
    { en: 'Longevity',                ta: 'ஆயுள்' },
    { en: 'Obstacles',                ta: 'தடைகள்' },
  ],
  // 9 — father, dharma, fortune
  [
    { en: 'Father',                   ta: 'தந்தை' },
    { en: 'Dharma',                   ta: 'தர்மம்' },
    { en: 'Fortune',                  ta: 'பாக்கியம்' },
  ],
  // 10 — career, karma
  [
    { en: 'Career',                   ta: 'தொழில்' },
    { en: 'Karma (action)',           ta: 'கர்மா (செயல்)' },
  ],
  // 11 — gains, income
  [
    { en: 'Gains',                    ta: 'லாபம்' },
    { en: 'Income',                   ta: 'வருமானம்' },
  ],
  // 12 — loss, expenditure, moksha, foreign
  [
    { en: 'Loss',                     ta: 'இழப்பு' },
    { en: 'Expenditure',              ta: 'செலவு' },
    { en: 'Moksha (liberation)',      ta: 'மோட்சம்' },
    { en: 'Foreign lands',            ta: 'வெளிநாடு' },
  ],
];

/** Localized labels for the functional-nature verdicts. */
export const FUNCTIONAL_NATURE_NAMES = {
  yogakaraka: { en: 'Yogakaraka',          ta: 'யோககாரகன்' },
  benefic:    { en: 'Functional benefic',  ta: 'செயல்பாட்டு சுபன்' },
  malefic:    { en: 'Functional malefic',  ta: 'செயல்பாட்டு பாபன்' },
  neutral:    { en: 'Functional neutral',  ta: 'செயல்பாட்டு நடுநிலை' },
  mixed:      { en: 'Mixed functional nature', ta: 'கலப்பு செயல்பாட்டு இயல்பு' },
} as const satisfies Record<string, LocalizedName>;

/** Note attached to planets sitting within the sandhi orb. */
export const SANDHI_NOTE: LocalizedName = {
  en: 'Weak placement (bhava sandhi)',
  ta: 'பலவீனமான நிலை (பாவ சந்தி)',
};
