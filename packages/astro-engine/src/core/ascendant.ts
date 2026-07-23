/**
 * Lagna (ascendant) and Midheaven from local apparent sidereal time,
 * true obliquity and geographic latitude.
 *
 * Asc = atan2( cos(RAMC), -( sin(RAMC)·cos(eps) + tan(phi)·sin(eps) ) )
 * MC  = atan2( sin(RAMC), cos(RAMC)·cos(eps) )
 *
 * where RAMC = local apparent sidereal time expressed in degrees.
 * Both results are tropical; subtract ayanamsa for sidereal (nirayana) values.
 */
import { normalizeDegrees } from './constants.js';
import { lstDegrees, trueObliquityDeg } from './ephemeris.js';

const DEG = Math.PI / 180;

export interface AnglesTropical {
  ascendant: number;
  midheaven: number;
  ramc: number;
  obliquity: number;
}

export function anglesTropical(date: Date, latitude: number, longitudeEast: number): AnglesTropical {
  const ramc = lstDegrees(date, longitudeEast);
  const eps = trueObliquityDeg(date);
  const th = ramc * DEG;
  const e = eps * DEG;
  const phi = latitude * DEG;

  let asc = Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(phi) * Math.sin(e))) / DEG;
  asc = normalizeDegrees(asc);

  let mc = Math.atan2(Math.sin(th), Math.cos(th) * Math.cos(e)) / DEG;
  mc = normalizeDegrees(mc);

  // The atan2 ascendant formula can land in the descendant half; the true
  // ascendant is always within 180° "ahead" of the MC in zodiacal order.
  const diff = normalizeDegrees(asc - mc);
  if (diff === 0 || diff >= 180) {
    asc = normalizeDegrees(asc + 180);
  }
  return { ascendant: asc, midheaven: mc, ramc, obliquity: eps };
}
