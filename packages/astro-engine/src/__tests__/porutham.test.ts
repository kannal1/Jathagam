import { describe, expect, it } from 'vitest';
import {
  GANA_OF, NADI_OF, RAJJU_OF, VASYA_OF, VEDHA_PAIRS, YONI_ENEMIES, YONI_OF, yoniScore,
} from '../modules/porutham/porutham-data.js';
import {
  computePorutham, manglikMatch, nakshatraCompatibilityRow, nakshatraCount,
  rasiFromNakshatraPada,
} from '../modules/porutham/porutham.js';

describe('table integrity', () => {
  it('every nakshatra classified in gana, nadi, rajju, yoni', () => {
    for (let i = 0; i < 27; i++) {
      expect(GANA_OF[i]).toBeDefined();
      expect(NADI_OF[i]).toBeDefined();
      expect(RAJJU_OF[i]).toBeDefined();
      expect(YONI_OF[i]).toBeDefined();
    }
  });
  it('gana/nadi classes have 9 members each; rajju 3/6/6/6/6', () => {
    const count = <T,>(arr: T[], v: T) => arr.filter((x) => x === v).length;
    for (const g of ['deva', 'manushya', 'rakshasa'] as const) expect(count(GANA_OF, g)).toBe(9);
    for (const n of ['aadi', 'madhya', 'antya'] as const) expect(count(NADI_OF, n)).toBe(9);
    expect(count(RAJJU_OF, 'sirasu')).toBe(3);
    for (const r of ['kandam', 'udharam', 'thodai', 'paadham'] as const) expect(count(RAJJU_OF, r)).toBe(6);
  });
  it('yoni score symmetric; enemies score 0; same scores 1', () => {
    for (const [a, b] of YONI_ENEMIES) {
      expect(yoniScore(a, b)).toBe(0);
      expect(yoniScore(b, a)).toBe(0);
    }
    expect(yoniScore('horse', 'horse')).toBe(1);
    expect(yoniScore('horse', 'elephant')).toBe(yoniScore('elephant', 'horse'));
  });
  it('vedha pairs cover 13 pairs, all distinct indices', () => {
    expect(VEDHA_PAIRS).toHaveLength(13);
    const seen = new Set(VEDHA_PAIRS.flat());
    expect(seen.size).toBe(26); // Chithirai (13) traditionally has no vedha partner
    expect(seen.has(13)).toBe(false);
  });
  it('vasya table has 12 rows with valid sign indices', () => {
    expect(VASYA_OF).toHaveLength(12);
    for (const row of VASYA_OF) for (const r of row) { expect(r).toBeGreaterThanOrEqual(0); expect(r).toBeLessThan(12); }
  });
});

describe('derivations', () => {
  it('rasi from nakshatra+pada: Ashwini p1 -> Mesham; Krittika p2 -> Rishabam; Punarpoosam p4 -> Kadagam', () => {
    expect(rasiFromNakshatraPada(0, 1)).toBe(0);
    expect(rasiFromNakshatraPada(2, 2)).toBe(1);
    expect(rasiFromNakshatraPada(6, 4)).toBe(3);
    expect(rasiFromNakshatraPada(26, 4)).toBe(11); // Revathi p4 -> Meenam
  });
  it('inclusive count arithmetic', () => {
    expect(nakshatraCount(3, 16)).toBe(14);
    expect(nakshatraCount(16, 3)).toBe(15);
    expect(nakshatraCount(5, 5)).toBe(1);
  });
});

describe('worked example: bride Rohini(3), groom Anusham(16)', () => {
  const r = computePorutham({ nakshatra: 3 }, { nakshatra: 16 });
  const item = (k: string) => r.items.find((i) => i.key === k)!;

  it('dina fails: count 14 mod 9 = 5', () => {
    expect(item('dina').score).toBe(0);
  });
  it('gana passes: manushya bride + deva groom', () => {
    expect(item('gana').score).toBe(1);
  });
  it('mahendra fails at count 14', () => {
    expect(item('mahendra').obtained).toBe(false);
  });
  it('sthree dheergam full at count 14 (>13)', () => {
    expect(item('sthree_dheergam').score).toBe(1);
  });
  it('rajju passes (kandam vs thodai), nadi passes (antya vs madhya)', () => {
    expect(item('rajju').obtained).toBe(true);
    expect(item('nadi').obtained).toBe(true);
    expect(r.vetoFlags).toHaveLength(0);
  });
  it('rasi excellent: Viruchigam is 7th from Rishabam', () => {
    expect(item('rasi').score).toBe(1);
    expect(item('rasi').reason).toContain('7');
  });
  it('total is the sum of item scores', () => {
    const sum = r.items.reduce((s, i) => s + i.score, 0);
    expect(r.total).toBeCloseTo(sum, 9);
    expect(r.percentage).toBe(Math.round((sum / 10) * 100));
  });
});

describe('veto flags', () => {
  it('same nadi couple raises nadi dosham veto', () => {
    // Ashwini(0) and Thiruvathirai(5) are both aadi nadi.
    const r = computePorutham({ nakshatra: 0 }, { nakshatra: 5 });
    expect(r.vetoFlags.some((v) => v.includes('Nadi'))).toBe(true);
    expect(r.verdict.en).toContain('Caution');
  });
  it('same rajju couple raises rajju veto (Mrigasheersham & Chithirai: sirasu)', () => {
    const r = computePorutham({ nakshatra: 4 }, { nakshatra: 13 });
    expect(r.vetoFlags.some((v) => v.includes('Rajju'))).toBe(true);
  });
});

describe('compatibility row & manglik matching', () => {
  it('row has 27 entries with 0..100 percentages', () => {
    const row = nakshatraCompatibilityRow(12);
    expect(row).toHaveLength(27);
    for (const e of row) {
      expect(e.percentage).toBeGreaterThanOrEqual(0);
      expect(e.percentage).toBeLessThanOrEqual(100);
    }
  });
  it('manglik matching: both manglik = compatible; one-sided = not', () => {
    expect(manglikMatch({ present: true, cancelled: false }, { present: true, cancelled: false }).compatible).toBe(true);
    expect(manglikMatch({ present: true, cancelled: false }, { present: false, cancelled: false }).compatible).toBe(false);
    expect(manglikMatch({ present: true, cancelled: true }, { present: false, cancelled: false }).compatible).toBe(true);
  });
});
