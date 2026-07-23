import { describe, expect, it } from 'vitest';
import {
  aspectedRasis, aspectsOnPlanet, compoundRelation, computeAllStrengths,
  conjunctions, isCombust, isNaturalBenefic, planetDignity, planetaryWars,
  planetStrengthReport, ucchaBala,
} from '../modules/strength.js';
import { mkChart, mkPlanet } from '../testing/factory.js';

describe('dignity', () => {
  const chart = mkChart(0, {});
  it('Sun at 10° Mesham is exalted; at 190° (Thulam) debilitated', () => {
    expect(planetDignity('sun', 10, chart.planets).dignity).toBe('exalted');
    expect(planetDignity('sun', 190, chart.planets).dignity).toBe('debilitated');
  });
  it('Saturn at 200° (20° Thulam) is exalted; Moon in Kadagam own', () => {
    expect(planetDignity('saturn', 200, chart.planets).dignity).toBe('exalted');
    expect(planetDignity('moon', 100, chart.planets).dignity).toBe('own');
  });
  it('moolatrikona degree ranges: Sun 0-20 Simmam, own beyond', () => {
    expect(planetDignity('sun', 120 + 10, chart.planets).dignity).toBe('moolatrikona');
    expect(planetDignity('sun', 120 + 25, chart.planets).dignity).toBe('own');
  });
  it('compound relation composition table', () => {
    expect(compoundRelation('friend', 'friend')).toBe('great_friend');
    expect(compoundRelation('friend', 'enemy')).toBe('neutral');
    expect(compoundRelation('neutral', 'friend')).toBe('friend');
    expect(compoundRelation('neutral', 'enemy')).toBe('enemy');
    expect(compoundRelation('enemy', 'friend')).toBe('neutral');
    expect(compoundRelation('enemy', 'enemy')).toBe('great_enemy');
  });
  it('worked compound example: Jupiter in Mesham with Mars 3 signs away', () => {
    // Mars natural friend of Jupiter; Mars in Mithunam = 3rd from Mesham => temporal friend
    const planets = [mkPlanet('jupiter', 10), mkPlanet('mars', 70), mkPlanet('sun', 200)];
    expect(planetDignity('jupiter', 10, planets).dignity).toBe('great_friend');
    // Mars in Thulam = 7th from Mesham => temporal enemy => friend+enemy = neutral
    const planets2 = [mkPlanet('jupiter', 10), mkPlanet('mars', 190), mkPlanet('sun', 200)];
    expect(planetDignity('jupiter', 10, planets2).dignity).toBe('neutral');
  });
});

describe('uccha bala', () => {
  it('is 1 at exaltation point, 0 at debilitation point, 0.5 quarter-way', () => {
    expect(ucchaBala('sun', 10)).toBeCloseTo(1, 9);
    expect(ucchaBala('sun', 190)).toBeCloseTo(0, 9);
    expect(ucchaBala('sun', 100)).toBeCloseTo(0.5, 9);
  });
});

describe('combustion', () => {
  it('Venus within 10° of Sun (direct) is combust; outside is not', () => {
    const near = mkChart(0, { sun: 100, venus: 108 }, { sparse: true });
    expect(isCombust('venus', near.planets).combust).toBe(true);
    const far = mkChart(0, { sun: 100, venus: 115 }, { sparse: true });
    expect(isCombust('venus', far.planets).combust).toBe(false);
  });
  it('retrograde Venus orb shrinks to 8°', () => {
    const planets = [mkPlanet('sun', 100), mkPlanet('venus', 109, { retrograde: true })];
    expect(isCombust('venus', planets).combust).toBe(false);
    const planets2 = [mkPlanet('sun', 100), mkPlanet('venus', 107.5, { retrograde: true })];
    expect(isCombust('venus', planets2).combust).toBe(true);
  });
  it('nodes and Sun never combust', () => {
    const chart = mkChart(0, { sun: 100, rahu: 100.5 }, { sparse: true });
    expect(isCombust('rahu', chart.planets).combust).toBe(false);
    expect(isCombust('sun', chart.planets).combust).toBe(false);
  });
});

describe('planetary war', () => {
  it('two tara grahas within 1° fight; higher latitude wins', () => {
    const planets = [
      mkPlanet('mars', 100.2, { latitude: 1.2 }),
      mkPlanet('jupiter', 100.8, { latitude: -0.5 }),
      mkPlanet('sun', 10),
    ];
    const wars = planetaryWars(planets);
    expect(wars).toHaveLength(1);
    expect(wars[0].winner).toBe('mars');
    expect(wars[0].loser).toBe('jupiter');
  });
  it('Sun/Moon/nodes never at war', () => {
    const planets = [mkPlanet('sun', 100), mkPlanet('moon', 100.4), mkPlanet('rahu', 100.2)];
    expect(planetaryWars(planets)).toHaveLength(0);
  });
});

describe('drishti and conjunctions', () => {
  it('Saturn aspects 3rd, 7th, 10th; Mars 4th, 7th, 8th; Jupiter 5th, 7th, 9th', () => {
    expect(aspectedRasis('saturn', 0).sort((a, b) => a - b)).toEqual([2, 6, 9]);
    expect(aspectedRasis('mars', 0).sort((a, b) => a - b)).toEqual([3, 6, 7]);
    expect(aspectedRasis('jupiter', 0).sort((a, b) => a - b)).toEqual([4, 6, 8]);
  });
  it('aspectsOnPlanet finds Jupiter aspecting Moon 9 signs away', () => {
    const planets = [mkPlanet('jupiter', 10), mkPlanet('moon', 250), mkPlanet('sun', 100)];
    const hits = aspectsOnPlanet('moon', planets);
    expect(hits.some((h) => h.from === 'jupiter' && h.drishti === 9)).toBe(true);
  });
  it('conjunction grouping', () => {
    const chart = mkChart(0, { sun: 12, mercury: 25, venus: 200 }, { sparse: true });
    const groups = conjunctions(chart.planets);
    expect(groups.find((g) => g.rasi === 0)?.planets.sort()).toEqual(['mercury', 'sun']);
  });
});

describe('natural benefic status', () => {
  it('waxing Moon benefic, waning malefic', () => {
    expect(isNaturalBenefic('moon', mkChart(0, { sun: 0, moon: 90 }, { sparse: true }).planets)).toBe(true);
    expect(isNaturalBenefic('moon', mkChart(0, { sun: 0, moon: 270 }, { sparse: true }).planets)).toBe(false);
  });
  it('Mercury with Saturn turns malefic; alone benefic', () => {
    expect(isNaturalBenefic('mercury', mkChart(0, { mercury: 15, saturn: 20, sun: 100 }, { sparse: true }).planets)).toBe(false);
    expect(isNaturalBenefic('mercury', mkChart(0, { mercury: 15, saturn: 200, sun: 100 }, { sparse: true }).planets)).toBe(true);
  });
});

describe('composite strength', () => {
  it('exalted Saturn scores far above debilitated Saturn', () => {
    const strong = planetStrengthReport('saturn', mkChart(0, { saturn: 200 })).value;
    const weak = planetStrengthReport('saturn', mkChart(0, { saturn: 20 })).value;
    expect(strong.score).toBeGreaterThan(weak.score + 30);
    expect(strong.score).toBeGreaterThanOrEqual(70);
    expect(weak.score).toBeLessThanOrEqual(40);
  });
  it('computeAllStrengths covers all nine grahas with explanations', () => {
    const all = computeAllStrengths(mkChart(15, {}));
    expect(Object.keys(all)).toHaveLength(9);
    for (const rep of Object.values(all)) {
      expect(rep.value.score).toBeGreaterThanOrEqual(0);
      expect(rep.value.score).toBeLessThanOrEqual(100);
      expect(rep.explanation.method.length).toBeGreaterThan(20);
      expect(rep.explanation.factors.length).toBeGreaterThan(2);
    }
  });
});
