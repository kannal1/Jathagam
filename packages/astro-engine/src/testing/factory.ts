/**
 * Test helpers: build synthetic charts with planets at chosen sidereal
 * longitudes (bypassing the ephemeris) so classical rules can be unit-tested
 * against precisely constructed configurations.
 */
import { degreesInRasi, rasiOf } from '../core/constants.js';
import { nakshatraOf } from '../core/nakshatra-data.js';
import type {
  AscendantPosition, PlanetId, PlanetPosition, RasiChart,
} from '../core/types.js';

export function mkPlanet(
  id: PlanetId,
  siderealLongitude: number,
  overrides: Partial<PlanetPosition> = {},
): PlanetPosition {
  return {
    id,
    tropicalLongitude: siderealLongitude, // irrelevant for rule tests
    siderealLongitude,
    latitude: 0,
    distanceAu: 1,
    speed: id === 'rahu' || id === 'ketu' ? -0.053 : 1,
    retrograde: id === 'rahu' || id === 'ketu',
    rasi: rasiOf(siderealLongitude),
    degreesInRasi: degreesInRasi(siderealLongitude),
    nakshatra: nakshatraOf(siderealLongitude),
    ...overrides,
  };
}

export function mkAscendant(siderealLongitude: number): AscendantPosition {
  return {
    tropicalLongitude: siderealLongitude,
    siderealLongitude,
    rasi: rasiOf(siderealLongitude),
    degreesInRasi: degreesInRasi(siderealLongitude),
    nakshatra: nakshatraOf(siderealLongitude),
    mcSidereal: (siderealLongitude + 270) % 360,
    mcTropical: (siderealLongitude + 270) % 360,
  };
}

/**
 * Build a chart from {planetId: siderealLongitude}. Planets not specified are
 * parked far away (spread across late degrees) unless `sparse` — then omitted.
 */
export function mkChart(
  ascLongitude: number,
  placements: Partial<Record<PlanetId, number>>,
  opts: { sparse?: boolean } = {},
): RasiChart {
  const defaults: Record<string, number> = {
    sun: 95, moon: 215, mercury: 110, venus: 65, mars: 275,
    jupiter: 155, saturn: 335, rahu: 5, ketu: 185,
  };
  const ids = opts.sparse
    ? (Object.keys(placements) as PlanetId[])
    : ([...new Set([...Object.keys(defaults), ...Object.keys(placements)])] as PlanetId[]);
  const planets = ids.map((id) => mkPlanet(id, placements[id] ?? defaults[id] ?? 0));
  const occupants: Record<number, PlanetId[]> = {};
  for (let r = 0; r < 12; r++) occupants[r] = [];
  for (const p of planets) occupants[p.rasi].push(p.id);
  return { ascendant: mkAscendant(ascLongitude), planets, occupants };
}
