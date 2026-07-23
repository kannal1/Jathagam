/**
 * Bhava (houses) module tests: whole-sign counting (including zodiac wrap),
 * Sripati/equal cusp geometry, sandhi flagging, drishti onto houses,
 * functional-nature (yogakaraka) tables and the documented strength score.
 */
import { describe, expect, it } from 'vitest';
import {
  DUSTHANA_HOUSES, KENDRA_HOUSES, SANDHI_ORB_DEGREES, TRIKONA_HOUSES,
  bhavaCusps, equalHouseCusps, functionalNature, houseAspects, houseStrength,
  planetsInBhava, simpleDignity, wholeSignHouses,
} from '../modules/houses.js';
import type { BhavaCusp } from '../modules/houses.js';
import {
  GRAHAS, degreesInRasi, houseCountBetween, normalizeDegrees, rasiOf,
} from '../core/constants.js';
import { nakshatraOf } from '../core/nakshatra-data.js';
import { computeRasiChart } from '../core/chart.js';
import type {
  AscendantPosition, Explanation, GrahaId, PlanetId, PlanetPosition, RasiChart,
} from '../core/types.js';

// ---------------------------------------------------------------------------
// Fixtures (pure, deterministic; ayanamsa treated as 0 so sidereal = tropical)
// ---------------------------------------------------------------------------

function makeAscendant(ascSidereal: number, mcSidereal: number): AscendantPosition {
  const asc = normalizeDegrees(ascSidereal);
  const mc = normalizeDegrees(mcSidereal);
  return {
    tropicalLongitude: asc,
    siderealLongitude: asc,
    rasi: rasiOf(asc),
    degreesInRasi: degreesInRasi(asc),
    nakshatra: nakshatraOf(asc),
    mcSidereal: mc,
    mcTropical: mc,
  };
}

function makePlanet(id: PlanetId, siderealLongitude: number): PlanetPosition {
  const lon = normalizeDegrees(siderealLongitude);
  return {
    id,
    tropicalLongitude: lon,
    siderealLongitude: lon,
    latitude: 0,
    distanceAu: 1,
    speed: 1,
    retrograde: false,
    rasi: rasiOf(lon),
    degreesInRasi: degreesInRasi(lon),
    nakshatra: nakshatraOf(lon),
  };
}

function makeChart(
  ascLon: number,
  placements: Record<GrahaId, number>,
  mcLon = normalizeDegrees(ascLon - 90),
): RasiChart {
  const planets = GRAHAS.map((g) => makePlanet(g, placements[g]));
  const occupants: Record<number, PlanetId[]> = {};
  for (let r = 0; r < 12; r++) occupants[r] = [];
  for (const p of planets) occupants[p.rasi].push(p.id);
  return { ascendant: makeAscendant(ascLon, mcLon), planets, occupants };
}

/** Every graha in a known dignity; lagna set per test. */
const PLACEMENTS_A: Record<GrahaId, number> = {
  sun: 10,      // 10° Mesham   (exalted)
  moon: 33,     //  3° Rishabam (exalted)
  mars: 5,      //  5° Mesham   (moolatrikona 0..12°)
  mercury: 160, // 10° Kanni    (exalted — whole-sign)
  jupiter: 95,  //  5° Kadagam  (exalted)
  venus: 357,   // 27° Meenam   (exalted)
  saturn: 200,  // 20° Thulam   (exalted)
  rahu: 50,     // Rishabam
  ketu: 230,    // Viruchigam
};

function expectExplanation(e: Explanation): void {
  expect(e.method.length).toBeGreaterThan(10);
  expect(e.meaning.length).toBeGreaterThan(10);
  expect(Array.isArray(e.factors)).toBe(true);
  expect(e.confidence).toBeGreaterThan(0);
  expect(e.confidence).toBeLessThanOrEqual(1);
}

function widths(cusps: BhavaCusp[]): number[] {
  return cusps.map((c) => normalizeDegrees(c.endSandhi - c.startSandhi));
}

// ---------------------------------------------------------------------------
// 1. Whole-sign houses
// ---------------------------------------------------------------------------

describe('wholeSignHouses', () => {
  it('wraps the zodiac for Meenam lagna: house 2 is Mesham, house 12 is Kumbam', () => {
    const chart = makeChart(345, PLACEMENTS_A); // 15° Meenam
    const { value: houses, explanation } = wholeSignHouses(chart);
    expect(houses).toHaveLength(12);
    expect(houses[0].rasi).toBe(11);            // Meenam itself
    expect(houses[0].lord).toBe('jupiter');
    expect(houses[1].rasi).toBe(0);             // wrap to Mesham
    expect(houses[1].lord).toBe('mars');
    expect(houses[11].rasi).toBe(10);           // Kumbam
    expect(houses[11].lord).toBe('saturn');
    expectExplanation(explanation);
  });

  it('covers each rasi exactly once and numbers houses 1..12', () => {
    const { value: houses } = wholeSignHouses(makeChart(129, PLACEMENTS_A)); // Simmam lagna
    expect(houses.map((h) => h.house)).toEqual([...Array(12)].map((_, i) => i + 1));
    expect([...houses.map((h) => h.rasi)].sort((a, b) => a - b))
      .toEqual([...Array(12)].map((_, i) => i));
  });

  it('reports occupants from the chart and localized significations', () => {
    const chart = makeChart(345, PLACEMENTS_A);
    const { value: houses } = wholeSignHouses(chart);
    // Mesham (rasi 0) is house 2 from Meenam lagna and holds Sun + Mars.
    expect(houses[1].occupants.sort()).toEqual(['mars', 'sun']);
    // Karakatva: house 2 = wealth/family/speech, house 12 has 4 entries incl. moksha.
    expect(houses[1].significations.map((s) => s.en)).toContain('Wealth');
    expect(houses[11].significations).toHaveLength(4);
    for (const h of houses) {
      expect(h.name.en.length).toBeGreaterThan(0);
      expect(h.name.ta.length).toBeGreaterThan(0);
      for (const s of h.significations) {
        expect(s.en.length).toBeGreaterThan(0);
        expect(s.ta.length).toBeGreaterThan(0);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// 2. Sripati and equal-house cusps
// ---------------------------------------------------------------------------

describe('bhavaCusps (Sripati)', () => {
  const asc = makeAscendant(100, 350); // asymmetric: MC->Asc = 110°, Asc->IC = 70°

  it('anchors the angles: Asc/IC/Desc/MC are the madhyas of bhavas 1/4/7/10', () => {
    const { value: cusps, explanation } = bhavaCusps(asc);
    expect(cusps[0].madhya).toBeCloseTo(100, 9);
    expect(cusps[3].madhya).toBeCloseTo(170, 9);  // IC = MC + 180
    expect(cusps[6].madhya).toBeCloseTo(280, 9);  // Desc = Asc + 180
    expect(cusps[9].madhya).toBeCloseTo(350, 9);
    expectExplanation(explanation);
  });

  it('trisects each quadrant', () => {
    const { value: cusps } = bhavaCusps(asc);
    expect(cusps[1].madhya).toBeCloseTo(100 + 70 / 3, 9);
    expect(cusps[2].madhya).toBeCloseTo(100 + 140 / 3, 9);
    expect(cusps[4].madhya).toBeCloseTo(170 + 110 / 3, 9);
    expect(cusps[10].madhya).toBeCloseTo(normalizeDegrees(350 + 110 / 3), 9);
  });

  it('has 12 madhyas strictly monotonic mod 360 and bhava widths summing to 360', () => {
    const { value: cusps } = bhavaCusps(asc);
    expect(cusps).toHaveLength(12);
    for (let i = 0; i < 12; i++) {
      const step = normalizeDegrees(cusps[(i + 1) % 12].madhya - cusps[i].madhya);
      expect(step).toBeGreaterThan(0);
      expect(step).toBeLessThan(180);
    }
    const total = widths(cusps).reduce((s, w) => s + w, 0);
    expect(total).toBeCloseTo(360, 6);
  });

  it('sandhis are contiguous and each madhya lies inside its own bhava', () => {
    const { value: cusps } = bhavaCusps(asc);
    for (let i = 0; i < 12; i++) {
      expect(cusps[i].endSandhi).toBeCloseTo(cusps[(i + 1) % 12].startSandhi, 9);
      const width = normalizeDegrees(cusps[i].endSandhi - cusps[i].startSandhi);
      const intoBhava = normalizeDegrees(cusps[i].madhya - cusps[i].startSandhi);
      expect(intoBhava).toBeGreaterThan(0);
      expect(intoBhava).toBeLessThan(width);
    }
  });

  it('reduces to 30° houses when the quadrants are equal (Asc - MC = 90°)', () => {
    const { value: cusps } = bhavaCusps(makeAscendant(100, 10));
    for (let i = 0; i < 12; i++) {
      expect(cusps[i].madhya).toBeCloseTo(normalizeDegrees(100 + 30 * i), 9);
      expect(widths(cusps)[i]).toBeCloseTo(30, 9);
    }
  });

  it('rejects degenerate angles (MC->Asc arc outside (0,180))', () => {
    expect(() => bhavaCusps(makeAscendant(100, 100))).toThrow(RangeError);
    expect(() => bhavaCusps(makeAscendant(100, 110))).toThrow(RangeError); // arc = 350°
  });
});

describe('equalHouseCusps', () => {
  it('spaces madhyas 30° apart from the lagna degree with sandhis at ±15°', () => {
    const { value: cusps, explanation } = equalHouseCusps(makeAscendant(15, 285));
    for (let i = 0; i < 12; i++) {
      expect(cusps[i].madhya).toBeCloseTo(normalizeDegrees(15 + 30 * i), 9);
      expect(widths(cusps)[i]).toBeCloseTo(30, 9);
    }
    expect(cusps[0].startSandhi).toBeCloseTo(0, 9);
    expect(cusps[0].endSandhi).toBeCloseTo(30, 9);
    expectExplanation(explanation);
  });
});

// ---------------------------------------------------------------------------
// 3. Planets in bhavas + sandhi flags
// ---------------------------------------------------------------------------

describe('planetsInBhava', () => {
  const cusps = equalHouseCusps(makeAscendant(15, 285)).value; // bhava 1 = [0, 30)

  it('assigns by half-open [startSandhi, endSandhi) interval', () => {
    const { value, explanation } = planetsInBhava([
      makePlanet('sun', 15),      // dead centre of bhava 1
      makePlanet('moon', 0),      // exactly on start sandhi -> still bhava 1
      makePlanet('mars', 29.999), // just inside bhava 1
      makePlanet('mercury', 30),  // exactly on end sandhi -> bhava 2
      makePlanet('jupiter', 345), // bhava 12 = [330, 360)
    ], cusps);
    expect(value.map((p) => p.bhava)).toEqual([1, 1, 1, 2, 12]);
    expectExplanation(explanation);
  });

  it(`flags placements within ${SANDHI_ORB_DEGREES}° of a sandhi as weak, with a Tamil note`, () => {
    const { value } = planetsInBhava([
      makePlanet('sun', 15),     // 15° from either sandhi
      makePlanet('moon', 1.4),   // 1.4° after start sandhi
      makePlanet('mars', 28.6),  // 1.4° before end sandhi
      makePlanet('venus', 16.6), // 13.4° from the nearer sandhi
    ], cusps);
    expect(value[0].nearSandhi).toBe(false);
    expect(value[0].note).toBeUndefined();
    expect(value[1].nearSandhi).toBe(true);
    expect(value[1].distanceToSandhi).toBeCloseTo(1.4, 9);
    expect(value[1].note?.en).toMatch(/bhava sandhi/i);
    expect(value[1].note?.ta).toContain('சந்தி');
    expect(value[2].nearSandhi).toBe(true);
    expect(value[3].nearSandhi).toBe(false);
    expect(value[3].distanceToSandhi).toBeCloseTo(13.4, 9);
  });

  it('handles bhavas that wrap 360° -> 0°', () => {
    const wrapped = equalHouseCusps(makeAscendant(350, 260)).value; // bhava 1 = [335, 5)
    const { value } = planetsInBhava([
      makePlanet('sun', 358),
      makePlanet('moon', 2),
      makePlanet('mars', 5),   // exactly at end sandhi -> bhava 2
      makePlanet('venus', 334.9),
    ], wrapped);
    expect(value.map((p) => p.bhava)).toEqual([1, 1, 2, 12]);
  });

  it('rejects cusp arrays that are not 12 long', () => {
    expect(() => planetsInBhava([makePlanet('sun', 10)], cusps.slice(0, 11))).toThrow(RangeError);
  });
});

// ---------------------------------------------------------------------------
// 4. Graha drishti onto houses
// ---------------------------------------------------------------------------

describe('houseAspects', () => {
  const chart = makeChart(15, PLACEMENTS_A); // Mesham lagna; Sun+Mars in rasi 0

  it('applies each graha\'s special drishti set with whole-sign counting', () => {
    const { value, explanation } = houseAspects(chart);
    const house7 = value[6]; // rasi 6 (Thulam)
    expect(house7.aspects.map((a) => `${a.planet}:${a.drishti}`).sort())
      .toEqual(['mars:7', 'sun:7']);
    const house10 = value[9]; // rasi 9 (Magaram)
    expect(house10.aspects.map((a) => `${a.planet}:${a.drishti}`).sort())
      .toEqual(['jupiter:7', 'rahu:9']);
    expectExplanation(explanation);
  });

  it('Mars in the lagna aspects houses 4, 7 and 8 exactly', () => {
    const { value } = houseAspects(chart);
    const marsHouses = value
      .filter((h) => h.aspects.some((a) => a.planet === 'mars'))
      .map((h) => h.house);
    expect(marsHouses).toEqual([4, 7, 8]);
  });

  it('total drishti count equals the sum of all drishti-set sizes (19)', () => {
    const { value } = houseAspects(chart);
    const total = value.reduce((s, h) => s + h.aspects.length, 0);
    expect(total).toBe(19); // 4 grahas x 1 aspect + 5 grahas x 3 aspects
  });
});

// ---------------------------------------------------------------------------
// 5. Functional nature / yogakaraka
// ---------------------------------------------------------------------------

describe('functionalNature', () => {
  const natureOf = (lagna: number, graha: GrahaId) =>
    functionalNature(lagna).value.find((a) => a.planet === graha)!;

  it('Thulam lagna: Saturn is yogakaraka (owns houses 4 and 5)', () => {
    const saturn = natureOf(6, 'saturn');
    expect(saturn.nature).toBe('yogakaraka');
    expect(saturn.ownedHouses).toEqual([4, 5]);
    expect(saturn.natureName.ta).toBe('யோககாரகன்');
  });

  it('matches the classical yogakaraka table for all six lagnas', () => {
    expect(natureOf(1, 'saturn').nature).toBe('yogakaraka');  // Rishabam
    expect(natureOf(3, 'mars').nature).toBe('yogakaraka');    // Kadagam
    expect(natureOf(4, 'mars').nature).toBe('yogakaraka');    // Simmam
    expect(natureOf(9, 'venus').nature).toBe('yogakaraka');   // Magaram
    expect(natureOf(10, 'venus').nature).toBe('yogakaraka');  // Kumbam
  });

  it('Mesham lagna has no yogakaraka at all', () => {
    const { value } = functionalNature(0);
    expect(value.every((a) => a.nature !== 'yogakaraka')).toBe(true);
  });

  it('classifies 3/6/11 lords malefic and trikona/kendra lords benefic (Thulam)', () => {
    expect(natureOf(6, 'sun').nature).toBe('malefic');      // owns 11
    expect(natureOf(6, 'jupiter').nature).toBe('malefic');  // owns 3 and 6
    expect(natureOf(6, 'moon').nature).toBe('benefic');     // owns 10
    expect(natureOf(6, 'mercury').nature).toBe('benefic');  // owns 9 (12 neutral)
    expect(natureOf(6, 'venus').nature).toBe('benefic');    // lagna lord (owns 1, 8)
  });

  it('nodes are neutral with no primary lordship', () => {
    for (const node of ['rahu', 'ketu'] as const) {
      const a = natureOf(6, node);
      expect(a.nature).toBe('neutral');
      expect(a.ownedHouses).toEqual([]);
    }
  });

  it('explanation names the yogakaraka and validates the lagna index', () => {
    const { explanation } = functionalNature(6);
    expect(explanation.meaning).toContain('Saturn');
    expectExplanation(explanation);
    expect(() => functionalNature(12)).toThrow(RangeError);
    expect(() => functionalNature(-1)).toThrow(RangeError);
    expect(() => functionalNature(1.5)).toThrow(RangeError);
  });
});

// ---------------------------------------------------------------------------
// 6. Dignity helper + house strength
// ---------------------------------------------------------------------------

describe('simpleDignity', () => {
  it('follows the classical precedence order', () => {
    expect(simpleDignity('sun', 0, 10)).toBe('exalted');
    expect(simpleDignity('sun', 6, 10)).toBe('debilitated');
    expect(simpleDignity('mercury', 5, 17)).toBe('exalted');      // whole-sign exaltation in Kanni
    expect(simpleDignity('venus', 5, 10)).toBe('debilitated');    // Kanni = 180° from Meenam
    expect(simpleDignity('saturn', 10, 10)).toBe('moolatrikona'); // 0..20 Kumbam
    expect(simpleDignity('saturn', 10, 25)).toBe('own');          // Kumbam past MT range
    expect(simpleDignity('mars', 0, 5)).toBe('moolatrikona');     // 0..12 Mesham
    expect(simpleDignity('mars', 0, 20)).toBe('own');
    expect(simpleDignity('sun', 4, 25)).toBe('own');              // Simmam past MT range
    expect(simpleDignity('moon', 3, 15)).toBe('own');
    expect(simpleDignity('jupiter', 4, 10)).toBe('friend');       // Simmam, lord Sun
    expect(simpleDignity('sun', 1, 10)).toBe('enemy');            // Rishabam, lord Venus
    expect(simpleDignity('sun', 2, 10)).toBe('neutral');          // Mithunam, lord Mercury
    expect(() => simpleDignity('sun', 12, 0)).toThrow(RangeError);
  });
});

describe('houseStrength', () => {
  const chart = makeChart(15, PLACEMENTS_A); // Mesham lagna

  it('house 1: base 50, Sun/Mars occupants -16, Saturn drishti -5, MT lord +15, trikona +10 = 54', () => {
    const { value, explanation } = houseStrength(1, chart);
    expect(value.score).toBe(54);
    expect(value.rasi).toBe(0);
    expect(value.lord).toBe('mars');
    expect(value.components[0]).toEqual({ label: 'base', points: 50 });
    expectExplanation(explanation);
    expect(explanation.factors.length).toBe(value.components.length);
  });

  it('house 4: Jupiter occupant +10, three malefic drishtis -15, exalted Moon lord +20 = 65', () => {
    const { value } = houseStrength(4, chart);
    expect(value.score).toBe(65);
    expect(value.lord).toBe('moon');
    const dignity = value.components.find((c) => c.label.includes('exalted'));
    expect(dignity?.points).toBe(20);
  });

  it('stays clamped to [0, 100] across all houses and lagnas', () => {
    for (const lagnaLon of [15, 129, 345]) {
      const c = makeChart(lagnaLon, PLACEMENTS_A);
      for (let h = 1; h <= 12; h++) {
        const { value } = houseStrength(h, c);
        expect(value.score).toBeGreaterThanOrEqual(0);
        expect(value.score).toBeLessThanOrEqual(100);
        expect(value.score).toBe(
          Math.max(0, Math.min(100, value.components.reduce((s, x) => s + x.points, 0))),
        );
      }
    }
  });

  it('validates the house number', () => {
    expect(() => houseStrength(0, chart)).toThrow(RangeError);
    expect(() => houseStrength(13, chart)).toThrow(RangeError);
    expect(() => houseStrength(1.5, chart)).toThrow(RangeError);
  });

  it('exposes the classical house groups used by the score', () => {
    expect([...KENDRA_HOUSES]).toEqual([1, 4, 7, 10]);
    expect([...TRIKONA_HOUSES]).toEqual([1, 5, 9]);
    expect([...DUSTHANA_HOUSES]).toEqual([6, 8, 12]);
  });
});

// ---------------------------------------------------------------------------
// 7. Integration with a real computed chart
// ---------------------------------------------------------------------------

describe('integration: Chennai 1990-05-15 06:30 IST', () => {
  const { chart } = computeRasiChart({
    year: 1990, month: 5, day: 15, hour: 6, minute: 30,
    place: { latitude: 13.0827, longitude: 80.2707 },
  });

  it('Sripati cusps from the real ascendant are consistent', () => {
    const { value: cusps } = bhavaCusps(chart.ascendant);
    expect(cusps[0].madhya).toBeCloseTo(chart.ascendant.siderealLongitude, 9);
    expect(cusps[9].madhya).toBeCloseTo(chart.ascendant.mcSidereal, 9);
    expect(widths(cusps).reduce((s, w) => s + w, 0)).toBeCloseTo(360, 6);
  });

  it('every planet lands in exactly one bhava 1..12', () => {
    const cusps = bhavaCusps(chart.ascendant).value;
    const { value } = planetsInBhava(chart.planets, cusps);
    expect(value).toHaveLength(chart.planets.length);
    for (const p of value) {
      expect(p.bhava).toBeGreaterThanOrEqual(1);
      expect(p.bhava).toBeLessThanOrEqual(12);
      expect(p.distanceToSandhi).toBeGreaterThanOrEqual(0);
    }
  });

  it('whole-sign houses and strength run end-to-end', () => {
    const { value: houses } = wholeSignHouses(chart);
    const placed = houses.reduce((s, h) => s + h.occupants.length, 0);
    expect(placed).toBe(chart.planets.length);
    for (let h = 1; h <= 12; h++) {
      const lordHouse = houseCountBetween(chart.ascendant.rasi, houses[h - 1].rasi);
      expect(lordHouse).toBe(h);
      const { value } = houseStrength(h, chart);
      expect(value.score).toBeGreaterThanOrEqual(0);
      expect(value.score).toBeLessThanOrEqual(100);
    }
  });
});
