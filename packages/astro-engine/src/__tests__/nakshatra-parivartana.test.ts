import { describe, expect, it } from 'vitest';
import { detectNakshatraParivartana } from '../modules/nakshatra-parivartana.js';
import { mkChart } from '../testing/factory.js';

describe('nakshatra saara parivartana (star-lord exchange)', () => {
  it('Sun in Rohini (Moon\'s star) + Moon in Karthigai (Sun\'s star) => exchange', () => {
    // Rohini spans 40°00'–53°20' (lord Moon); Karthigai 26°40'–40°00' (lord Sun).
    const chart = mkChart(10, { sun: 45, moon: 30 });
    const results = detectNakshatraParivartana(chart);
    const hit = results.find((r) => r.key === 'nak_parivartana_moon-sun');
    expect(hit).toBeDefined();
    expect(hit!.stars.find((s) => s.planet === 'sun')!.starLord).toBe('moon');
    expect(hit!.stars.find((s) => s.planet === 'moon')!.starLord).toBe('sun');
    expect(hit!.name.ta).toContain('நட்சத்திர சார பரிவர்த்தனை');
  });

  it('kind: Maha when houses are clean (lagna Mesham -> both in 2nd)', () => {
    const chart = mkChart(10, { sun: 45, moon: 30 });
    const hit = detectNakshatraParivartana(chart).find((r) => r.key === 'nak_parivartana_moon-sun')!;
    expect(hit.housesInvolved).toEqual([2, 2]);
    expect(hit.kind).toBe('Maha');
    expect(hit.strength).toBeCloseTo(0.8, 5);
  });

  it('kind: Dainya when a participant occupies a dusthana (lagna Thulam -> 8th)', () => {
    // Same longitudes, lagna Thulam (190°): Rishabam becomes house 8.
    const chart = mkChart(190, { sun: 45, moon: 30 });
    const hit = detectNakshatraParivartana(chart).find((r) => r.key === 'nak_parivartana_moon-sun')!;
    expect(hit.housesInvolved).toEqual([8, 8]);
    expect(hit.kind).toBe('Dainya');
  });

  it('no exchange when only one side holds (Moon in own star)', () => {
    // Sun in Rohini (Moon's), Moon in Hastham (Moon's own star: 160°–173°20').
    const chart = mkChart(10, { sun: 45, moon: 165 });
    expect(detectNakshatraParivartana(chart).find((r) => r.key.includes('moon-sun'))).toBeUndefined();
  });

  it('one-directional star placement never fires (asymmetry check)', () => {
    // Mars in Poosam (Saturn's star: 93°20'–106°40'), Saturn in Mesham
    // (Ketu's star Ashwini 0-13°20') — no mutual exchange.
    const chart = mkChart(10, { mars: 100, saturn: 5 });
    expect(detectNakshatraParivartana(chart).find((r) => r.key.includes('mars-saturn'))).toBeUndefined();
  });

  it('every result carries bilingual effect + cited explanation', () => {
    const results = detectNakshatraParivartana(mkChart(10, { sun: 45, moon: 30 }));
    for (const r of results) {
      expect(r.effect.ta.length).toBeGreaterThan(5);
      expect(r.explanation.method).toContain('star-lord exchange');
      expect(r.explanation.factors.length).toBeGreaterThanOrEqual(3);
    }
  });
});
