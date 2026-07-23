/**
 * Core chart assembly: birth input -> time context -> planet positions -> rasi chart.
 * Every module (dasa, vargas, yogas, doshas, panchangam, predictions) consumes
 * the structures produced here.
 */
import {
  ALL_PLANETS, degreesInRasi, normalizeDegrees, rasiOf,
} from './constants.js';
import { nakshatraOf } from './nakshatra-data.js';
import {
  ayanamsaDegrees, gastHours, julianDayTt, lstDegrees, longitudeSpeed, tropicalPosition,
} from './ephemeris.js';
import { anglesTropical } from './ascendant.js';
import { julianDayUt, resolveInstant } from './time.js';
import type {
  AscendantPosition, BirthInput, EngineOptions, PlanetId, PlanetPosition, RasiChart, TimeContext,
} from './types.js';

export const DEFAULT_OPTIONS: Required<EngineOptions> = {
  ayanamsa: 'lahiri',
  nodeType: 'true',
};

export function computeTimeContext(input: BirthInput, options: EngineOptions = {}): TimeContext {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const instant = resolveInstant(input);
  const jdUt = julianDayUt(instant.utcDate);
  return {
    utcDate: instant.utcDate,
    julianDayUt: jdUt,
    julianDayTt: julianDayTt(instant.utcDate),
    gastHours: gastHours(instant.utcDate),
    lstDegrees: lstDegrees(instant.utcDate, input.place.longitude),
    timezone: instant.timezone,
    utcOffsetMinutes: instant.utcOffsetMinutes,
    localIso: instant.localIso,
    ayanamsaDegrees: ayanamsaDegrees(opts.ayanamsa, instant.utcDate),
    ayanamsaSystem: opts.ayanamsa,
  };
}

export function computePlanetPosition(
  planet: PlanetId,
  utcDate: Date,
  ayanamsa: number,
  options: Required<EngineOptions>,
): PlanetPosition {
  const pos = tropicalPosition(planet, utcDate, options.nodeType);
  const speed = longitudeSpeed(planet, utcDate, options.nodeType);
  const sidereal = normalizeDegrees(pos.longitude - ayanamsa);
  return {
    id: planet,
    tropicalLongitude: pos.longitude,
    siderealLongitude: sidereal,
    latitude: pos.latitude,
    distanceAu: pos.distanceAu,
    speed,
    // Rahu/Ketu move retrograde by nature; the true node can briefly go direct,
    // which the sign of `speed` captures faithfully.
    retrograde: speed < 0,
    rasi: rasiOf(sidereal),
    degreesInRasi: degreesInRasi(sidereal),
    nakshatra: nakshatraOf(sidereal),
  };
}

export function computeAllPlanets(
  utcDate: Date,
  ayanamsa: number,
  options: EngineOptions = {},
): PlanetPosition[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  return ALL_PLANETS.map((p) => computePlanetPosition(p, utcDate, ayanamsa, opts));
}

export function computeAscendant(
  utcDate: Date,
  latitude: number,
  longitudeEast: number,
  ayanamsa: number,
): AscendantPosition {
  const angles = anglesTropical(utcDate, latitude, longitudeEast);
  const sidereal = normalizeDegrees(angles.ascendant - ayanamsa);
  const mcSidereal = normalizeDegrees(angles.midheaven - ayanamsa);
  return {
    tropicalLongitude: angles.ascendant,
    siderealLongitude: sidereal,
    rasi: rasiOf(sidereal),
    degreesInRasi: degreesInRasi(sidereal),
    nakshatra: nakshatraOf(sidereal),
    mcSidereal,
    mcTropical: angles.midheaven,
  };
}

/** Compute the full rasi (D1) chart for a birth. */
export function computeRasiChart(input: BirthInput, options: EngineOptions = {}): {
  time: TimeContext;
  chart: RasiChart;
} {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const time = computeTimeContext(input, opts);
  const planets = computeAllPlanets(time.utcDate, time.ayanamsaDegrees, opts);
  const ascendant = computeAscendant(
    time.utcDate,
    input.place.latitude,
    input.place.longitude,
    time.ayanamsaDegrees,
  );
  const occupants: Record<number, PlanetId[]> = {};
  for (let r = 0; r < 12; r++) occupants[r] = [];
  for (const p of planets) occupants[p.rasi].push(p.id);
  return { time, chart: { ascendant, planets, occupants } };
}
