/** Short chart-cell labels for the nine grahas, per language. */
export const PLANET_SHORT: Record<string, { en: string; ta: string }> = {
  sun: { en: 'Su', ta: 'சூ' },
  moon: { en: 'Mo', ta: 'சं' },
  mars: { en: 'Ma', ta: 'செ' },
  mercury: { en: 'Me', ta: 'பு' },
  jupiter: { en: 'Ju', ta: 'கு' },
  venus: { en: 'Ve', ta: 'சு' },
  saturn: { en: 'Sa', ta: 'ச' },
  rahu: { en: 'Ra', ta: 'ரா' },
  ketu: { en: 'Ke', ta: 'கே' },
  uranus: { en: 'Ur', ta: 'யு' },
  neptune: { en: 'Ne', ta: 'நெ' },
  pluto: { en: 'Pl', ta: 'பு' },
};

export function planetShort(id: string, lang: 'en' | 'ta'): string {
  return PLANET_SHORT[id]?.[lang] ?? id.slice(0, 2);
}

/** Full graha names for timeline/dasa labels (client-side copy). */
export const PLANET_FULL: Record<string, { en: string; ta: string }> = {
  sun: { en: 'Sun', ta: 'சூரியன்' },
  moon: { en: 'Moon', ta: 'சந்திரன்' },
  mars: { en: 'Mars', ta: 'செவ்வாய்' },
  mercury: { en: 'Mercury', ta: 'புதன்' },
  jupiter: { en: 'Jupiter', ta: 'குரு' },
  venus: { en: 'Venus', ta: 'சுக்கிரன்' },
  saturn: { en: 'Saturn', ta: 'சனி' },
  rahu: { en: 'Rahu', ta: 'ராகு' },
  ketu: { en: 'Ketu', ta: 'கேது' },
};

/** Prediction domain names (client-side copy of the engine's DOMAIN_NAMES). */
export const DOMAIN_LABELS: Record<string, { en: string; ta: string }> = {
  career: { en: 'Career', ta: 'தொழில்' },
  marriage: { en: 'Marriage', ta: 'திருமணம்' },
  health: { en: 'Health', ta: 'உடல்நலம்' },
  education: { en: 'Education', ta: 'கல்வி' },
  wealth: { en: 'Wealth', ta: 'செல்வம்' },
  children: { en: 'Children', ta: 'குழந்தைகள்' },
  foreign: { en: 'Foreign', ta: 'வெளிநாடு' },
};

/** The 12 rasi names, index 0 = Mesham … 11 = Meenam (kept client-side so the
 *  browser bundle never pulls in the Node-oriented engine barrel). */
export const RASI_NAMES: { en: string; ta: string }[] = [
  { en: 'Mesham', ta: 'மேஷம்' },
  { en: 'Rishabam', ta: 'ரிஷபம்' },
  { en: 'Mithunam', ta: 'மிதுனம்' },
  { en: 'Kadagam', ta: 'கடகம்' },
  { en: 'Simmam', ta: 'சிம்மம்' },
  { en: 'Kanni', ta: 'கன்னி' },
  { en: 'Thulam', ta: 'துலாம்' },
  { en: 'Viruchigam', ta: 'விருச்சிகம்' },
  { en: 'Dhanusu', ta: 'தனுசு' },
  { en: 'Magaram', ta: 'மகரம்' },
  { en: 'Kumbam', ta: 'கும்பம்' },
  { en: 'Meenam', ta: 'மீனம்' },
];
