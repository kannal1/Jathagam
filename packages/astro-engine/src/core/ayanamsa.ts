/**
 * Ayanamsa (precession offset between tropical and sidereal zodiacs).
 *
 * Method: each named ayanamsa is anchored to its widely published value at
 * J2000.0 and propagated with the IAU 2006 accumulated general precession
 * polynomial. This reproduces published Lahiri/KP/Raman tables to within a few
 * arcseconds across 1800-2200 (well below the engine's overall accuracy target).
 *
 * 'true_chitrapaksha' is computed astronomically instead: it is defined by the
 * condition "Chitra (Spica) at exactly 180° sidereal", i.e.
 * ayanamsa = apparent tropical longitude of Spica - 180°.
 * That computation lives in ephemeris.ts (needs the star engine); here we
 * expose the polynomial systems and a registry hook.
 */
import type { AyanamsaSystem } from './types.js';

/** Anchored J2000 values in decimal degrees. */
const J2000_VALUES: Record<Exclude<AyanamsaSystem, 'true_chitrapaksha'>, number> = {
  lahiri: 23.85236,        // 23°51'08.5" — N.C. Lahiri / Indian Astronomical Ephemeris
  krishnamurti: 23.76139,  // 23°45'41"   — KP (Krishnamurti Paddhati)
  raman: 22.49556,         // 22°29'44"   — B.V. Raman
};

/**
 * IAU 2006 accumulated general precession in longitude, arcseconds,
 * T = Julian centuries (TT) from J2000.0.
 */
function accumulatedPrecessionArcsec(T: number): number {
  return 5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T * T * T;
}

/**
 * Ayanamsa in degrees for polynomial systems.
 * @param jdTt Julian Day in Terrestrial Time.
 */
export function ayanamsaPolynomial(system: Exclude<AyanamsaSystem, 'true_chitrapaksha'>, jdTt: number): number {
  const T = (jdTt - 2451545.0) / 36525.0;
  return J2000_VALUES[system] + accumulatedPrecessionArcsec(T) / 3600.0;
}

export const AYANAMSA_DESCRIPTIONS: Record<AyanamsaSystem, string> = {
  lahiri:
    'Lahiri (Chitrapaksha) — official Indian government ayanamsa; sidereal zodiac anchored so that the star Chitra (Spica) sits near 180°.',
  krishnamurti: 'Krishnamurti (KP) ayanamsa, used in Krishnamurti Paddhati stellar astrology.',
  raman: 'B.V. Raman ayanamsa, used in the Raman school.',
  true_chitrapaksha:
    'True Chitrapaksha — computed each instant from the apparent position of Spica so that Chitra is at exactly 180° sidereal.',
};
