import { describe, expect, it } from 'vitest';
import {
  computeAllVargas, computeVarga, isVargottama, navamsaRasiFromElement,
  navamsaRasiFromQuality, vargaPlacement,
} from '../modules/vargas.js';
import { VARGA_IDS } from '../modules/vargas-data.js';
import { mkChart } from '../testing/factory.js';

describe('navamsa (D9)', () => {
  it('quality and element formulations agree across the whole zodiac', () => {
    for (let lon = 0; lon < 360; lon += 0.5) {
      expect(navamsaRasiFromQuality(lon)).toBe(navamsaRasiFromElement(lon));
    }
  });

  it('boundary cases per element group', () => {
    // Mesham (fire, chara): first navamsa = Mesham, last = Dhanusu.
    expect(vargaPlacement(0.0001, 'D9').rasi).toBe(0);
    expect(vargaPlacement(29.9999, 'D9').rasi).toBe(8);
    // Rishabam (earth, sthira): counts from Magaram.
    expect(vargaPlacement(30.0001, 'D9').rasi).toBe(9);
    expect(vargaPlacement(59.9999, 'D9').rasi).toBe(5);
    // Mithunam (air, ubhaya): counts from Thulam.
    expect(vargaPlacement(60.0001, 'D9').rasi).toBe(6);
    // Kadagam (water, chara-by-water-rule): counts from Kadagam.
    expect(vargaPlacement(90.0001, 'D9').rasi).toBe(3);
  });
});

describe('hora (D2)', () => {
  it('odd sign: first half Simmam (Sun), second half Kadagam (Moon); even reversed', () => {
    expect(vargaPlacement(10, 'D2').rasi).toBe(4);  // 10° Mesham
    expect(vargaPlacement(20, 'D2').rasi).toBe(3);  // 20° Mesham
    expect(vargaPlacement(40, 'D2').rasi).toBe(3);  // 10° Rishabam
    expect(vargaPlacement(50, 'D2').rasi).toBe(4);  // 20° Rishabam
  });
});

describe('trimsamsa (D30) unequal bands', () => {
  it('odd sign bands: Mars5/Saturn5/Jupiter8/Mercury7/Venus5', () => {
    expect(vargaPlacement(4.9, 'D30').rasi).toBe(0);   // Mesham (Mars)
    expect(vargaPlacement(5.1, 'D30').rasi).toBe(10);  // Kumbam (Saturn)
    expect(vargaPlacement(17.9, 'D30').rasi).toBe(8);  // Dhanusu (Jupiter)
    expect(vargaPlacement(24.9, 'D30').rasi).toBe(2);  // Mithunam (Mercury)
    expect(vargaPlacement(29.9, 'D30').rasi).toBe(6);  // Thulam (Venus)
  });
  it('even sign bands: Venus5/Mercury7/Jupiter8/Saturn5/Mars5', () => {
    expect(vargaPlacement(30 + 4.9, 'D30').rasi).toBe(1);   // Rishabam (Venus)
    expect(vargaPlacement(30 + 11.9, 'D30').rasi).toBe(5);  // Kanni (Mercury)
    expect(vargaPlacement(30 + 19.9, 'D30').rasi).toBe(11); // Meenam (Jupiter)
    expect(vargaPlacement(30 + 24.9, 'D30').rasi).toBe(9);  // Magaram (Saturn)
    expect(vargaPlacement(30 + 29.9, 'D30').rasi).toBe(7);  // Viruchigam (Mars)
  });
  it('band degrees rescale to [0,30)', () => {
    const p = vargaPlacement(14, 'D30'); // odd, Jupiter band 10-18 => (14-10)/8*30 = 15
    expect(p.degreesInRasi).toBeCloseTo(15, 9);
  });
});

describe('other vargas spot checks', () => {
  it('D3 drekkana: 1st/2nd/3rd decans of Simmam -> Simmam, Dhanusu, Mesham', () => {
    expect(vargaPlacement(125, 'D3').rasi).toBe(4);
    expect(vargaPlacement(135, 'D3').rasi).toBe(8);
    expect(vargaPlacement(145, 'D3').rasi).toBe(0);
  });
  it('D10: odd from itself, even from 9th', () => {
    expect(vargaPlacement(1, 'D10').rasi).toBe(0);        // 1° Mesham -> Mesham
    expect(vargaPlacement(31, 'D10').rasi).toBe(9);       // 1° Rishabam -> Magaram
  });
  it('D60: sign advances every half degree from the sign itself', () => {
    expect(vargaPlacement(0.4, 'D60').rasi).toBe(0);
    expect(vargaPlacement(0.6, 'D60').rasi).toBe(1);
    expect(vargaPlacement(29.6, 'D60').rasi).toBe((0 + 59) % 12);
  });
});

describe('vargottama', () => {
  it('first navamsa of a chara sign is vargottama', () => {
    expect(isVargottama({ siderealLongitude: 1 })).toBe(true);      // Mesham p1
    expect(isVargottama({ siderealLongitude: 5 })).toBe(false);
  });
  it('middle navamsa of a sthira sign is vargottama (Simmam 13°20-16°40)', () => {
    expect(isVargottama({ siderealLongitude: 120 + 15 })).toBe(true);
    expect(isVargottama({ siderealLongitude: 120 + 5 })).toBe(false);
  });
  it('last navamsa of an ubhaya sign is vargottama', () => {
    expect(isVargottama({ siderealLongitude: 60 + 28 })).toBe(true); // Mithunam end
  });
});

describe('full varga set', () => {
  const chart = mkChart(123.4, { sun: 10, moon: 200.5, mars: 298 });
  it('produces all 16 charts with every planet placed validly', () => {
    const { value } = computeAllVargas(chart);
    expect(Object.keys(value.charts)).toHaveLength(16);
    for (const id of VARGA_IDS) {
      const dc = value.charts[id];
      expect(Object.keys(dc.planets)).toHaveLength(chart.planets.length);
      for (const place of Object.values(dc.planets)) {
        expect(place.rasi).toBeGreaterThanOrEqual(0);
        expect(place.rasi).toBeLessThan(12);
        expect(place.degreesInRasi).toBeGreaterThanOrEqual(0);
        expect(place.degreesInRasi).toBeLessThan(30);
      }
      const total = Object.values(dc.occupants).flat();
      expect(total).toHaveLength(chart.planets.length);
    }
  });
  it('D1 equals the rasi chart placements', () => {
    const d1 = computeVarga(chart, 'D1').value;
    for (const p of chart.planets) expect(d1.planets[p.id].rasi).toBe(p.rasi);
  });
});
