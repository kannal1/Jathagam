/**
 * Ephemeris adapter.
 *
 * Wraps `astronomy-engine` (MIT; VSOP87-derived planetary theory + high-accuracy
 * lunar theory, aberration, precession, nutation) to produce APPARENT GEOCENTRIC
 * ECLIPTIC-OF-DATE coordinates — the frame classical jyotisha positions live in.
 * Documented accuracy of the underlying library is within ~1 arcminute for all
 * bodies over 1700-2200 (planets typically a few arcseconds).
 *
 * Rahu/Ketu are computed from the lunar orbit theory (Meeus, Astronomical
 * Algorithms ch. 47): mean node polynomial plus the classical periodic
 * corrections for the true (osculating) node.
 *
 * The adapter is the ONLY module that talks to the astronomy library, so a
 * Swiss Ephemeris backend can be swapped in behind the same interface.
 */
import * as AstronomyImport from 'astronomy-engine';
import { normalizeDegrees } from './constants.js';

// astronomy-engine ships as CommonJS. Under Node's native ESM loader (tsx,
// `node --loader`) the real exports land on `.default`; under bundler-style
// loaders (vitest/esbuild, Next) they are hoisted onto the namespace. Pick
// whichever actually carries the API so both paths work. The `.default` lookup
// goes through an `any` alias so webpack's static ESM analysis doesn't flag it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AstronomyAny = AstronomyImport as any;
const Astronomy = (
  (AstronomyAny.default && AstronomyAny.default.Body ? AstronomyAny.default : AstronomyImport)
) as typeof AstronomyImport;
import { ayanamsaPolynomial } from './ayanamsa.js';
import type { AyanamsaSystem, NodeType, PlanetId } from './types.js';

const DEG = Math.PI / 180;

const BODY_MAP: Partial<Record<PlanetId, AstronomyImport.Body>> = {
  sun: Astronomy.Body.Sun,
  moon: Astronomy.Body.Moon,
  mercury: Astronomy.Body.Mercury,
  venus: Astronomy.Body.Venus,
  mars: Astronomy.Body.Mars,
  jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn,
  uranus: Astronomy.Body.Uranus,
  neptune: Astronomy.Body.Neptune,
  pluto: Astronomy.Body.Pluto,
};

// Spica / Chitra, J2000: RA 13h25m11.579s, Dec -11°09'40.75", ~250 ly.
// Used for the True Chitrapaksha ayanamsa.
let spicaDefined = false;
function ensureSpica(): void {
  if (!spicaDefined) {
    Astronomy.DefineStar(Astronomy.Body.Star1, 13.41988306, -11.16132, 250);
    spicaDefined = true;
  }
}

export interface EclipticPosition {
  /** Apparent geocentric ecliptic longitude of date, degrees [0,360). */
  longitude: number;
  /** Apparent geocentric ecliptic latitude, degrees. */
  latitude: number;
  /** Geocentric distance in AU (0 for nodes). */
  distanceAu: number;
}

export function astroTime(date: Date): AstronomyImport.AstroTime {
  return Astronomy.MakeTime(date);
}

/** Julian Day (TT) — includes delta-T, from the library's TT time scale. */
export function julianDayTt(date: Date): number {
  return 2451545.0 + Astronomy.MakeTime(date).tt;
}

/** Greenwich apparent sidereal time in hours [0,24). */
export function gastHours(date: Date): number {
  return Astronomy.SiderealTime(Astronomy.MakeTime(date));
}

/** Local apparent sidereal time in degrees [0,360) — this is the RAMC. */
export function lstDegrees(date: Date, longitudeEast: number): number {
  return normalizeDegrees(gastHours(date) * 15 + longitudeEast);
}

/** True obliquity of the ecliptic (mean obliquity + nutation), degrees. */
export function trueObliquityDeg(date: Date): number {
  // Rotate the equator-of-date north pole into ecliptic-of-date coordinates;
  // its ecliptic latitude is (90° - epsilon).
  const time = Astronomy.MakeTime(date);
  const rot = Astronomy.Rotation_EQD_ECT(time);
  const pole = Astronomy.RotateVector(rot, new Astronomy.Vector(0, 0, 1, time));
  const sph = Astronomy.SphereFromVector(pole);
  return 90 - sph.lat;
}

/** Apparent geocentric ecliptic-of-date position of a physical body. */
export function bodyEclipticOfDate(planet: PlanetId, date: Date): EclipticPosition {
  const body = BODY_MAP[planet];
  if (!body) throw new Error(`No physical body for ${planet}; use lunarNode() for rahu/ketu`);
  const time = Astronomy.MakeTime(date);
  // Geocentric vector in J2000 equatorial frame, corrected for light travel
  // time and aberration => apparent position.
  const vec = Astronomy.GeoVector(body, time, true);
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const ecl = Astronomy.RotateVector(rot, vec);
  const sph = Astronomy.SphereFromVector(ecl);
  return { longitude: normalizeDegrees(sph.lon), latitude: sph.lat, distanceAu: sph.dist };
}

/** Fundamental lunar/solar arguments (Meeus ch. 47), degrees. T = TT centuries from J2000. */
function fundamentalArguments(T: number) {
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + (T * T * T) / 545868 - (T ** 4) / 113065000;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + (T * T * T) / 24490000;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + (T * T * T) / 69699 - (T ** 4) / 14712000;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T - (T * T * T) / 3526000 + (T ** 4) / 863310000;
  return { D, M, Mp, F };
}

/**
 * Longitude of the Moon's ascending node (Rahu), degrees, mean equinox of date.
 * Meeus ch. 47: mean node polynomial; `true` adds the classical periodic terms
 * giving the osculating ("true") node used by most jyotisha software.
 */
export function lunarNodeLongitude(date: Date, type: NodeType): number {
  const T = (julianDayTt(date) - 2451545.0) / 36525.0;
  let omega =
    125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T ** 4) / 60616000;
  if (type === 'true') {
    const { D, M, Mp, F } = fundamentalArguments(T);
    omega +=
      -1.4979 * Math.sin(2 * (D - F) * DEG) -
      0.15 * Math.sin(M * DEG) -
      0.1226 * Math.sin(2 * D * DEG) +
      0.1176 * Math.sin(2 * F * DEG) -
      0.0801 * Math.sin(2 * (Mp - F) * DEG);
  }
  return normalizeDegrees(omega);
}

/** Tropical (of-date) position of any planet incl. Rahu/Ketu. */
export function tropicalPosition(planet: PlanetId, date: Date, nodeType: NodeType = 'true'): EclipticPosition {
  if (planet === 'rahu' || planet === 'ketu') {
    const rahu = lunarNodeLongitude(date, nodeType);
    return {
      longitude: planet === 'rahu' ? rahu : normalizeDegrees(rahu + 180),
      latitude: 0,
      distanceAu: 0,
    };
  }
  return bodyEclipticOfDate(planet, date);
}

/** d(longitude)/dt in degrees/day via central difference (dt = 0.02 d). */
export function longitudeSpeed(planet: PlanetId, date: Date, nodeType: NodeType = 'true'): number {
  const dtDays = 0.02;
  const before = tropicalPosition(planet, new Date(date.getTime() - dtDays * 43200000), nodeType).longitude;
  const after = tropicalPosition(planet, new Date(date.getTime() + dtDays * 43200000), nodeType).longitude;
  let diff = after - before;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return diff / dtDays;
}

/** Ayanamsa in degrees at an instant for the given system. */
export function ayanamsaDegrees(system: AyanamsaSystem, date: Date): number {
  if (system === 'true_chitrapaksha') {
    ensureSpica();
    const time = Astronomy.MakeTime(date);
    const vec = Astronomy.GeoVector(Astronomy.Body.Star1, time, true);
    const ecl = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(time), vec);
    const sph = Astronomy.SphereFromVector(ecl);
    return normalizeDegrees(sph.lon - 180);
  }
  return ayanamsaPolynomial(system, julianDayTt(date));
}

export type RiseSetBody = 'sun' | 'moon';
export type RiseSetDirection = 'rise' | 'set';

/**
 * Next rise or set of the Sun/Moon at a location, searching forward from
 * `startUtc` for up to `limitDays`. Returns null in polar no-event windows.
 */
export function searchRiseSet(
  body: RiseSetBody,
  latitude: number,
  longitude: number,
  direction: RiseSetDirection,
  startUtc: Date,
  limitDays = 2,
  elevation = 0,
): Date | null {
  const observer = new Astronomy.Observer(latitude, longitude, elevation);
  const astroBody = body === 'sun' ? Astronomy.Body.Sun : Astronomy.Body.Moon;
  const dir = direction === 'rise' ? +1 : -1;
  const result = Astronomy.SearchRiseSet(astroBody, observer, dir, Astronomy.MakeTime(startUtc), limitDays);
  return result ? result.date : null;
}

/**
 * Search the instant (within [startUtc, startUtc + limitDays]) when the
 * apparent geocentric ecliptic longitude of `planet` crosses `targetLongitude`.
 * Used for solar-month (sankranti) boundaries, transit hits, tithi ends, etc.
 * Bisection on the wrapped angular difference; ~1 second precision.
 */
export function searchLongitudeCrossing(
  planet: PlanetId,
  targetLongitude: number,
  startUtc: Date,
  limitDays: number,
  nodeType: NodeType = 'true',
): Date | null {
  const f = (d: Date) => {
    let diff = tropicalPosition(planet, d, nodeType).longitude - targetLongitude;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    return diff;
  };
  const stepDays = 0.25;
  let t0 = startUtc;
  let v0 = f(t0);
  for (let d = stepDays; d <= limitDays + 1e-9; d += stepDays) {
    const t1 = new Date(startUtc.getTime() + d * 86400000);
    const v1 = f(t1);
    // Detect a forward crossing of 0 (negative -> positive through zero).
    if (v0 < 0 && v1 >= 0) {
      let lo = t0.getTime();
      let hi = t1.getTime();
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        if (f(new Date(mid)) < 0) lo = mid; else hi = mid;
      }
      return new Date((lo + hi) / 2);
    }
    t0 = t1;
    v0 = v1;
  }
  return null;
}
