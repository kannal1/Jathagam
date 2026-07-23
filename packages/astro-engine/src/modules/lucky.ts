/**
 * Lucky factors — number, colour, day, direction, gem pointer — every value
 * derived from the chart (janma nakshatra lord, lagna lord, strongest
 * functional benefic), never random.
 */
import { PLANET_NAMES, RASIS, WEEKDAY_LORDS, WEEKDAY_NAMES } from '../core/constants.js';
import type { Explanation, GrahaId, LocalizedName, RasiChart } from '../core/types.js';
import { computeAllStrengths } from './strength.js';
import { GRAHA_REMEDIES } from './remedies.js';

/** Classical planet -> number mapping (numerology of the grahas). */
export const PLANET_NUMBER: Record<GrahaId, number> = {
  sun: 1, moon: 2, jupiter: 3, rahu: 4, mercury: 5, venus: 6, ketu: 7, saturn: 8, mars: 9,
};

/** Direction lords (dik palaka convention used in muhurtha). */
export const PLANET_DIRECTION: Record<GrahaId, LocalizedName> = {
  sun:     { en: 'East',       ta: 'கிழக்கு' },
  venus:   { en: 'South-East', ta: 'தென்கிழக்கு' },
  mars:    { en: 'South',      ta: 'தெற்கு' },
  rahu:    { en: 'South-West', ta: 'தென்மேற்கு' },
  saturn:  { en: 'West',       ta: 'மேற்கு' },
  moon:    { en: 'North-West', ta: 'வடமேற்கு' },
  mercury: { en: 'North',      ta: 'வடக்கு' },
  jupiter: { en: 'North-East', ta: 'வடகிழக்கு' },
  ketu:    { en: 'North-West', ta: 'வடமேற்கு' },
};

export interface LuckyFactors {
  numbers: { value: number; from: string }[];
  colors: { value: LocalizedName; from: string }[];
  day: { value: LocalizedName; from: string };
  directions: { value: LocalizedName; from: string }[];
  gemstone: { value: LocalizedName; caution: string; from: string };
  explanation: Explanation;
}

export function luckyFactors(chart: RasiChart): LuckyFactors {
  const moon = chart.planets.find((p) => p.id === 'moon')!;
  const nakLord = moon.nakshatra.lord;
  const lagnaLord = RASIS[chart.ascendant.rasi].lord;

  const strengths = computeAllStrengths(chart);
  // strongest benefic-for-the-chart planet
  const strongestBenefic = (Object.values(strengths)
    .filter((r) => r.value.benefic)
    .sort((a, b) => b.value.score - a.value.score)[0]?.value.planet) ?? 'jupiter';
  // weakest benefic (gem target: amplify a weak friend, never an enemy)
  const weakestBenefic = (Object.values(strengths)
    .filter((r) => r.value.benefic)
    .sort((a, b) => a.value.score - b.value.score)[0]?.value.planet) ?? 'jupiter';

  const beneficDay = WEEKDAY_LORDS.indexOf(strongestBenefic);
  const dayIndex = beneficDay >= 0 ? beneficDay : WEEKDAY_LORDS.indexOf(lagnaLord);

  return {
    numbers: [
      { value: PLANET_NUMBER[nakLord], from: `janma nakshatra lord ${PLANET_NAMES[nakLord].en}` },
      { value: PLANET_NUMBER[lagnaLord], from: `lagna lord ${PLANET_NAMES[lagnaLord].en}` },
    ],
    colors: [
      { value: GRAHA_REMEDIES[lagnaLord].color, from: `lagna lord ${PLANET_NAMES[lagnaLord].en}` },
      { value: GRAHA_REMEDIES[RASIS[moon.rasi].lord].color, from: `moon-sign lord ${PLANET_NAMES[RASIS[moon.rasi].lord].en}` },
    ],
    day: {
      value: WEEKDAY_NAMES[dayIndex >= 0 ? dayIndex : 4],
      from: `weekday of the strongest chart benefic ${PLANET_NAMES[strongestBenefic].en}`,
    },
    directions: [
      { value: PLANET_DIRECTION[lagnaLord], from: `lagna lord ${PLANET_NAMES[lagnaLord].en}` },
      { value: PLANET_DIRECTION[strongestBenefic], from: `strongest benefic ${PLANET_NAMES[strongestBenefic].en}` },
    ],
    gemstone: {
      value: GRAHA_REMEDIES[weakestBenefic].gemstone.name,
      caution: GRAHA_REMEDIES[weakestBenefic].gemstone.caution,
      from: `weakest chart benefic ${PLANET_NAMES[weakestBenefic].en} (a gem amplifies its planet, so we strengthen a weak friend)`,
    },
    explanation: {
      method: 'Numbers from the classical graha-number map applied to the janma nakshatra lord and lagna lord; '
        + 'colours from the lagna/moon-sign lords\' graha colours; day from the strongest functional benefic\'s weekday; '
        + 'directions from the dik-palaka table; gemstone targets the weakest natural-benefic planet.',
      meaning: 'Supportive correspondences derived from the strongest and weakest chart factors.',
      factors: [
        `janma nakshatra lord: ${nakLord}`,
        `lagna lord: ${lagnaLord}`,
        `strongest benefic: ${strongestBenefic}`,
        `weakest benefic (gem target): ${weakestBenefic}`,
      ],
      confidence: 0.75,
    },
  };
}
