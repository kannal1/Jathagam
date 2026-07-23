import { describe, expect, it } from 'vitest';
import {
  BADHAKA_STHANA, MARAKA_STHANAS_BY_QUALITY, marakaBadhaka,
} from '../modules/maraka-badhaka.js';
import { mkChart } from '../testing/factory.js';

const forLagna = (rasi: number) => marakaBadhaka(mkChart(rasi * 30 + 5, {}));
const marakaPlanets = (r: ReturnType<typeof marakaBadhaka>) =>
  r.marakaLords.map((m) => m.planet).sort();

describe('quality tables (Tamil school)', () => {
  it('maraka sthanas: chara 2&7, sthira 3&8, ubhaya 7&11', () => {
    expect(MARAKA_STHANAS_BY_QUALITY).toEqual({ chara: [2, 7], sthira: [3, 8], ubhaya: [7, 11] });
  });
  it('badhaka sthana: chara 11, sthira 9, ubhaya 7', () => {
    expect(BADHAKA_STHANA).toEqual({ chara: 11, sthira: 9, ubhaya: 7 });
  });
});

describe('chara lagnas (மேஷம், கடகம், துலாம், மகரம்) — maraka 2&7, badhaka 11', () => {
  it('Kadagam: maraka Sun & Saturn; badhaka Venus', () => {
    const r = forLagna(3);
    expect(r.marakaSthanas).toEqual([2, 7]);
    expect(marakaPlanets(r)).toEqual(['saturn', 'sun']);
    expect(r.badhakaLord.planet).toBe('venus');
  });
  it('Thulam: maraka Mars (rules 2 & 7); badhaka Sun', () => {
    const r = forLagna(6);
    expect(marakaPlanets(r)).toEqual(['mars']);
    expect(r.marakaLords[0].rulesHouses.sort()).toEqual([2, 7]);
    expect(r.badhakaLord.planet).toBe('sun');
  });
  it('Magaram: maraka Saturn & Moon; badhaka Mars', () => {
    const r = forLagna(9);
    expect(marakaPlanets(r)).toEqual(['moon', 'saturn']);
    expect(r.badhakaLord.planet).toBe('mars');
  });
  it('Mesham: maraka Venus (rules 2 & 7); badhaka Saturn (11th lord)', () => {
    const r = forLagna(0);
    expect(marakaPlanets(r)).toEqual(['venus']);
    expect(r.badhakaLord.planet).toBe('saturn');
  });
});

describe('sthira lagnas (ரிஷபம், சிம்மம், விருச்சிகம், கும்பம்) — maraka 3&8, badhaka 9', () => {
  it('Rishabam: maraka Moon & Jupiter; badhaka Saturn', () => {
    const r = forLagna(1);
    expect(r.marakaSthanas).toEqual([3, 8]);
    expect(marakaPlanets(r)).toEqual(['jupiter', 'moon']);
    expect(r.badhakaSthana).toBe(9);
    expect(r.badhakaLord.planet).toBe('saturn');
  });
  it('Simmam: maraka Venus & Jupiter; badhaka Mars', () => {
    const r = forLagna(4);
    expect(marakaPlanets(r)).toEqual(['jupiter', 'venus']);
    expect(r.badhakaLord.planet).toBe('mars');
  });
  it('Viruchigam: maraka Saturn & Mercury; badhaka Moon', () => {
    const r = forLagna(7);
    expect(marakaPlanets(r)).toEqual(['mercury', 'saturn']);
    expect(r.badhakaLord.planet).toBe('moon');
  });
  it('Kumbam: maraka Mars & Mercury; badhaka Venus', () => {
    const r = forLagna(10);
    expect(marakaPlanets(r)).toEqual(['mars', 'mercury']);
    expect(r.badhakaLord.planet).toBe('venus');
  });
});

describe('ubhaya lagnas (மிதுனம், கன்னி, தனுசு, மீனம்) — maraka 7&11, badhaka 7', () => {
  it('Mithunam: maraka Jupiter & Mars; badhaka Jupiter (7th lord, dual role)', () => {
    const r = forLagna(2);
    expect(r.marakaSthanas).toEqual([7, 11]);
    expect(marakaPlanets(r)).toEqual(['jupiter', 'mars']);
    expect(r.badhakaSthana).toBe(7);
    expect(r.badhakaLord.planet).toBe('jupiter');
  });
  it('Kanni: maraka Jupiter & Moon; badhaka Jupiter', () => {
    const r = forLagna(5);
    expect(marakaPlanets(r)).toEqual(['jupiter', 'moon']);
    expect(r.badhakaLord.planet).toBe('jupiter');
  });
  it('Dhanusu: maraka Mercury & Venus; badhaka Mercury (7th lord by rule)', () => {
    const r = forLagna(8);
    expect(marakaPlanets(r)).toEqual(['mercury', 'venus']);
    expect(r.badhakaLord.planet).toBe('mercury');
  });
  it('Meenam: maraka Mercury & Saturn; badhaka Mercury', () => {
    const r = forLagna(11);
    expect(marakaPlanets(r)).toEqual(['mercury', 'saturn']);
    expect(r.badhakaLord.planet).toBe('mercury');
  });
});

describe('neutralization (நிவர்த்தி): neecha or hidden in 6/8/12 -> good results', () => {
  it('maraka lord debilitated => neutralized with neecha reason', () => {
    // Mesham lagna: maraka = Venus (2&7). Venus in Kanni (155°) = debilitated
    // (and 6th house — both reasons fire).
    const r = marakaBadhaka(mkChart(10, { venus: 155 }));
    const venus = r.marakaLords[0];
    expect(venus.planet).toBe('venus');
    expect(venus.debilitated).toBe(true);
    expect(venus.inDusthana).toBe(true);
    expect(venus.neutralized).toBe(true);
    expect(venus.neutralizedReasons.length).toBe(2);
  });
  it('maraka lord in the 12th (not debilitated) => neutralized by dusthana only', () => {
    // Mesham lagna: Venus in Meenam (345°) = exalted but 12th house.
    const r = marakaBadhaka(mkChart(10, { venus: 345 }));
    const venus = r.marakaLords[0];
    expect(venus.debilitated).toBe(false);
    expect(venus.placedInHouse).toBe(12);
    expect(venus.neutralized).toBe(true);
  });
  it('badhaka lord in the 8th => neutralized', () => {
    // Mesham lagna: badhaka = Saturn (11th lord). Saturn in Viruchigam (220°) = 8th.
    const r = marakaBadhaka(mkChart(10, { saturn: 220 }));
    expect(r.badhakaLord.placedInHouse).toBe(8);
    expect(r.badhakaLord.neutralized).toBe(true);
  });
  it('well-placed role lords stay effective', () => {
    // Mesham lagna: Venus in Rishabam (2nd, own sign), Saturn in Thulam (7th, exalted).
    const r = marakaBadhaka(mkChart(10, { venus: 40, saturn: 200 }));
    expect(r.marakaLords[0].neutralized).toBe(false);
    expect(r.badhakaLord.neutralized).toBe(false);
  });
  it('explanation states the neutralization rule', () => {
    const r = marakaBadhaka(mkChart(10, { venus: 155 }));
    expect(r.explanation.method).toContain('Neutralization');
    expect(r.explanation.factors[0]).toContain('NEUTRALIZED');
  });
});

describe('secondary marakas & per-house rows', () => {
  it('grahas occupying the quality-specific maraka sthanas are listed', () => {
    // Rishabam lagna (sthira: sthanas 3 & 8). 3rd = Kadagam (90-120),
    // 8th = Dhanusu (240-270). Put Sun in Kadagam, Venus in Dhanusu.
    const r = marakaBadhaka(mkChart(35, { sun: 100, venus: 250 }));
    const found = r.marakaOccupants.map((m) => `${m.planet}:${m.house}`);
    expect(found).toContain('sun:3');
    expect(found).toContain('venus:8');
  });
  it('per-house flags follow the quality tables (Mithunam lagna)', () => {
    const r = forLagna(2); // ubhaya
    expect(r.perHouse).toHaveLength(12);
    expect(r.perHouse.filter((x) => x.isMarakaSthana).map((x) => x.house)).toEqual([7, 11]);
    expect(r.perHouse.filter((x) => x.isBadhakaSthana).map((x) => x.house)).toEqual([7]);
    for (const row of r.perHouse) {
      expect(row.lordIsMaraka).toBe(row.lord === 'jupiter' || row.lord === 'mars');
      expect(row.lordIsBadhaka).toBe(row.lord === 'jupiter');
    }
  });
  it('explanation cites the quality-based school', () => {
    const r = forLagna(1);
    expect(r.explanation.method).toContain('sthira -> 3 & 8');
    expect(r.explanation.method).toContain('maraka sthanas 3 & 8');
  });
});
