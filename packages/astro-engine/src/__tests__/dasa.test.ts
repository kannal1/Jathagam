/**
 * Vimshottari dasa module tests: classical invariants, boundary behaviour,
 * exact tiling of sub-periods, and the balance-at-birth clipping subtlety.
 *
 * Year convention under test: 1 vimshottari year = 365.25 days exactly.
 */
import { describe, expect, it } from 'vitest';
import { VIMSHOTTARI } from '../core/constants.js';
import { nakshatraOf } from '../core/nakshatra-data.js';
import type { GrahaId, NakshatraPosition } from '../core/types.js';
import {
  DASA_YEAR_MS,
  antarasOf,
  bhuktisOf,
  dasaChainAt,
  dasaTimeline,
  pratyantarasOf,
  subPeriods,
  vimshottariDasa,
  vimshottariYearsOf,
  type DasaPeriod,
} from '../modules/dasa.js';

const BIRTH = new Date(Date.UTC(1990, 4, 15, 1, 0, 0));
const BIRTH_MS = BIRTH.getTime();

/** Moon at exactly 0° Ashwini: Ketu mahadasa, zero elapsed. */
const ASHWINI_ZERO: NakshatraPosition = { index: 0, pada: 1, lord: 'ketu', fraction: 0 };
/** Moon at exactly 50% of Bharani: Venus mahadasa, half elapsed. */
const BHARANI_HALF: NakshatraPosition = { index: 1, pada: 3, lord: 'venus', fraction: 0.5 };

function yearsToMs(y: number): number {
  return y * DASA_YEAR_MS;
}

/** Children must exactly tile the parent's [start, end] — no gaps, no overlaps. */
function expectTiles(parent: DasaPeriod, children: DasaPeriod[]): void {
  expect(children.length).toBeGreaterThan(0);
  expect(children[0].start.getTime()).toBe(parent.start.getTime());
  expect(children[children.length - 1].end.getTime()).toBe(parent.end.getTime());
  for (let i = 1; i < children.length; i++) {
    expect(children[i].start.getTime()).toBe(children[i - 1].end.getTime());
  }
  for (const c of children) {
    expect(c.end.getTime()).toBeGreaterThan(c.start.getTime());
  }
}

describe('vimshottari table invariants', () => {
  it('the nine mahadasa lords total exactly 120 years', () => {
    const total = VIMSHOTTARI.reduce((sum, e) => sum + e.years, 0);
    expect(total).toBe(120);
    expect(VIMSHOTTARI).toHaveLength(9);
  });

  it('vimshottariYearsOf matches the classical table', () => {
    const expected: Record<GrahaId, number> = {
      ketu: 7, venus: 20, sun: 6, moon: 10, mars: 7,
      rahu: 18, jupiter: 16, saturn: 19, mercury: 17,
    };
    for (const [lord, years] of Object.entries(expected)) {
      expect(vimshottariYearsOf(lord as GrahaId)).toBe(years);
    }
  });
});

describe('vimshottariDasa — Moon at exactly 0° Ashwini', () => {
  const tree = vimshottariDasa(ASHWINI_ZERO, BIRTH);

  it('starts Ketu with the full 7 years as balance', () => {
    expect(tree.startingLord).toBe('ketu');
    expect(tree.balanceYears).toBe(7);
    const first = tree.mahadasas[0];
    expect(first.lord).toBe('ketu');
    expect(first.start.getTime()).toBe(BIRTH_MS);
    expect(first.fullStart.getTime()).toBe(BIRTH_MS); // nothing elapsed before birth
    expect(first.end.getTime()).toBe(BIRTH_MS + yearsToMs(7));
    expect(first.years).toBeCloseTo(7, 9);
    expect(first.fullYears).toBeCloseTo(7, 9);
  });

  it('yields exactly 9 mahadasas in classical order summing to 120 years', () => {
    expect(tree.mahadasas).toHaveLength(9);
    expect(tree.mahadasas.map((m) => m.lord)).toEqual([
      'ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury',
    ]);
    const sum = tree.mahadasas.reduce((s, m) => s + m.years, 0);
    expect(sum).toBeCloseTo(120, 8);
    expect(tree.mahadasas[8].end.getTime()).toBe(BIRTH_MS + yearsToMs(120));
  });

  it('mahadasas tile birth..birth+120y with no gaps', () => {
    for (let i = 1; i < tree.mahadasas.length; i++) {
      expect(tree.mahadasas[i].start.getTime()).toBe(tree.mahadasas[i - 1].end.getTime());
    }
  });

  it('labels periods with Tamil + English names', () => {
    expect(tree.mahadasas[0].lordName.ta).toBe('கேது');
    expect(tree.mahadasas[0].lordName.en).toContain('Ketu');
    expect(tree.nakshatraName.en).toBe('Ashwini');
    expect(tree.nakshatraName.ta).toBe('அசுவினி');
  });

  it('carries a complete Explanation object', () => {
    const ex = tree.explanation;
    expect(ex.method).toContain('365.25');
    expect(ex.method).toContain('Ashwini');
    expect(ex.meaning.length).toBeGreaterThan(0);
    expect(ex.factors.some((f) => f.includes('அசுவினி'))).toBe(true);
    expect(ex.confidence).toBeGreaterThan(0);
    expect(ex.confidence).toBeLessThanOrEqual(1);
  });
});

describe('vimshottariDasa — Moon at 50% of Bharani', () => {
  const tree = vimshottariDasa(BHARANI_HALF, BIRTH);

  it('starts Venus with a balance of exactly 10 years', () => {
    expect(tree.startingLord).toBe('venus');
    expect(tree.balanceYears).toBe(10);
    const first = tree.mahadasas[0];
    expect(first.lord).toBe('venus');
    expect(first.start.getTime()).toBe(BIRTH_MS);
    // Notional start is 10y before birth (half of the 20y Venus period elapsed).
    expect(first.fullStart.getTime()).toBe(BIRTH_MS - yearsToMs(10));
    expect(first.years).toBeCloseTo(10, 9);
    expect(first.fullYears).toBeCloseTo(20, 9);
  });

  it('continues the cycle: Sun follows Venus, and Venus recurs as the 10th period', () => {
    expect(tree.mahadasas).toHaveLength(10);
    expect(tree.mahadasas.map((m) => m.lord)).toEqual([
      'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury', 'ketu', 'venus',
    ]);
    expect(tree.mahadasas[1].years).toBeCloseTo(6, 9);
    expect(tree.mahadasas[9].years).toBeCloseTo(20, 9);
  });

  it('covers at least birth..birth+120y (last period never end-clipped)', () => {
    const last = tree.mahadasas[tree.mahadasas.length - 1];
    expect(last.end.getTime()).toBeGreaterThanOrEqual(BIRTH_MS + yearsToMs(120));
    expect(last.end.getTime()).toBe(BIRTH_MS + yearsToMs(130)); // 10 + 110 full + 20 - 10
  });

  it('agrees with nakshatraOf() output for 20° sidereal (50% into Bharani)', () => {
    const nak = nakshatraOf(20);
    expect(nak.index).toBe(1);
    expect(nak.lord).toBe('venus');
    expect(nak.fraction).toBeCloseTo(0.5, 12);
    const t2 = vimshottariDasa(nak, BIRTH);
    expect(t2.startingLord).toBe('venus');
    expect(t2.balanceYears).toBeCloseTo(10, 8);
  });
});

describe('input validation', () => {
  it('rejects out-of-range nakshatra index, fraction, and invalid dates', () => {
    const bad = (p: Partial<NakshatraPosition>) =>
      () => vimshottariDasa({ ...ASHWINI_ZERO, ...p }, BIRTH);
    expect(bad({ index: 27 })).toThrow(RangeError);
    expect(bad({ index: -1 })).toThrow(RangeError);
    expect(bad({ index: 1.5 })).toThrow(RangeError);
    expect(bad({ fraction: 1 })).toThrow(RangeError);
    expect(bad({ fraction: -0.01 })).toThrow(RangeError);
    expect(bad({ fraction: Number.NaN })).toThrow(RangeError);
    expect(() => vimshottariDasa(ASHWINI_ZERO, new Date(Number.NaN))).toThrow(RangeError);
  });

  it('level guards reject periods of the wrong level', () => {
    const tree = vimshottariDasa(ASHWINI_ZERO, BIRTH);
    const maha = tree.mahadasas[0];
    const bhukti = bhuktisOf(maha)[0];
    expect(() => bhuktisOf(bhukti)).toThrow(TypeError);
    expect(() => antarasOf(maha)).toThrow(TypeError);
    expect(() => pratyantarasOf(bhukti)).toThrow(TypeError);
  });
});

describe('the subtle part — bhukti expansion of the partial first mahadasa', () => {
  // Venus mahadasa bhukti order: Venus, Sun, Moon, Mars, Rahu, Jupiter, Saturn,
  // Mercury, Ketu. Cumulative elapsed fractions of the 20y span:
  //   Venus 20/120, Sun 26/120, Moon 36/120, Mars 43/120, Rahu 61/120, ...
  // Birth at 50% elapsed (60/120) falls INSIDE the Rahu bhukti (43/120..61/120).
  const tree = vimshottariDasa(BHARANI_HALF, BIRTH);
  const first = tree.mahadasas[0];
  const bhuktis = bhuktisOf(first);

  it('the first bhukti at birth is Venus/Rahu — NOT Venus/Venus', () => {
    expect(bhuktis[0].lord).toBe('rahu');
    expect(bhuktis[0].lord).not.toBe('venus');
  });

  it('the remaining bhukti sequence is mid-cycle: Rahu, Jupiter, Saturn, Mercury, Ketu', () => {
    expect(bhuktis.map((b) => b.lord)).toEqual(['rahu', 'jupiter', 'saturn', 'mercury', 'ketu']);
  });

  it('the straddling Rahu bhukti is clipped to birth but keeps its notional span', () => {
    const rahu = bhuktis[0];
    expect(rahu.start.getTime()).toBe(BIRTH_MS);
    expect(rahu.fullStart.getTime()).toBeLessThan(BIRTH_MS);
    // Notional Rahu bhukti = 20y * 18/120 = 3y starting 43/120 into the 20y span.
    expect(rahu.fullYears).toBeCloseTo(3, 6);
    // Remaining at birth = (61/120)*20 - 10 = 1/6 year.
    expect(rahu.years).toBeCloseTo(1 / 6, 6);
    const expectedFullStart = Math.round(
      first.fullStart.getTime() + (43 / 120) * (first.end.getTime() - first.fullStart.getTime()),
    );
    expect(rahu.fullStart.getTime()).toBe(expectedFullStart);
  });

  it('clipped bhuktis sum to the balance (10y) and tile the clipped mahadasa', () => {
    const sum = bhuktis.reduce((s, b) => s + b.years, 0);
    expect(sum).toBeCloseTo(tree.balanceYears, 8);
    expectTiles(first, bhuktis);
  });

  it('a full (unclipped) mahadasa expands into all 9 bhuktis starting with its own lord', () => {
    const sunMaha = tree.mahadasas[1];
    const sunBhuktis = bhuktisOf(sunMaha);
    expect(sunBhuktis).toHaveLength(9);
    expect(sunBhuktis.map((b) => b.lord)).toEqual([
      'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury', 'ketu', 'venus',
    ]);
    // Proportion rule: child years = parent full years * child lord years / 120.
    expect(sunBhuktis[0].years).toBeCloseTo((6 * 6) / 120, 6);
    expect(sunBhuktis[8].years).toBeCloseTo((6 * 20) / 120, 6);
  });
});

describe('continuity — every child partition exactly tiles its parent', () => {
  const tree = vimshottariDasa(BHARANI_HALF, BIRTH);

  it('bhuktis tile every mahadasa (ends == next start, ms-exact)', () => {
    for (const maha of tree.mahadasas) {
      expectTiles(maha, bhuktisOf(maha));
    }
  });

  it('antaras tile every bhukti of the first three mahadasas', () => {
    for (const maha of tree.mahadasas.slice(0, 3)) {
      for (const bhukti of bhuktisOf(maha)) {
        expectTiles(bhukti, antarasOf(bhukti));
      }
    }
  });

  it('pratyantaras tile every antara of the partial first mahadasa', () => {
    for (const bhukti of bhuktisOf(tree.mahadasas[0])) {
      for (const antara of antarasOf(bhukti)) {
        expectTiles(antara, pratyantarasOf(antara));
      }
    }
  });

  it('a pratyantara has no further sub-periods', () => {
    const pratyantara = pratyantarasOf(
      antarasOf(bhuktisOf(tree.mahadasas[1])[0])[0],
    )[0];
    expect(pratyantara.level).toBe('pratyantara');
    expect(subPeriods(pratyantara)).toEqual([]);
  });
});

describe('dasaChainAt', () => {
  const tree = vimshottariDasa(ASHWINI_ZERO, BIRTH);

  it('at birth all four levels are Ketu with zero elapsed', () => {
    const chain = dasaChainAt(tree, BIRTH);
    expect(chain.mahadasa.period.lord).toBe('ketu');
    expect(chain.bhukti.period.lord).toBe('ketu');
    expect(chain.antara.period.lord).toBe('ketu');
    expect(chain.pratyantara.period.lord).toBe('ketu');
    expect(chain.mahadasa.elapsedFraction).toBeCloseTo(0, 9);
    expect(chain.mahadasa.remainingFraction).toBeCloseTo(1, 9);
    expect(chain.mahadasa.remaining.formatted).toBe('7y 0m 0d');
  });

  it('at birth + 1y lands in Ketu/Venus/Rahu/Mars (hand-computed boundaries)', () => {
    // Ketu maha (7y): Ketu bhukti ends 49/120 y, Venus bhukti ends 189/120 y.
    // Inside Venus bhukti, antara boundaries (years from birth):
    //   Venus .6028, Sun .6611, Moon .7583, Mars .8264, Rahu 1.0014 → 1y in Rahu.
    // Inside Rahu antara, pratyantara boundaries: ... Venus .9678, Sun .9766,
    //   Moon .9912, Mars 1.0014 → 1y in the Mars pratyantara.
    const chain = dasaChainAt(tree, new Date(BIRTH_MS + yearsToMs(1)));
    expect(chain.mahadasa.period.lord).toBe('ketu');
    expect(chain.bhukti.period.lord).toBe('venus');
    expect(chain.antara.period.lord).toBe('rahu');
    expect(chain.pratyantara.period.lord).toBe('mars');
    expect(chain.mahadasa.elapsedFraction).toBeCloseTo(1 / 7, 6);
  });

  it('containment is start-inclusive, end-exclusive at bhukti boundaries', () => {
    const bhuktis = bhuktisOf(tree.mahadasas[0]);
    const atBoundary = dasaChainAt(tree, bhuktis[0].end);
    expect(atBoundary.bhukti.period.lord).toBe(bhuktis[1].lord);
    const justBefore = dasaChainAt(tree, new Date(bhuktis[0].end.getTime() - 1));
    expect(justBefore.bhukti.period.lord).toBe(bhuktis[0].lord);
  });

  it('for the 50% Bharani birth the chain at birth reports the mid-cycle bhukti', () => {
    const halfTree = vimshottariDasa(BHARANI_HALF, BIRTH);
    const chain = dasaChainAt(halfTree, BIRTH);
    expect(chain.mahadasa.period.lord).toBe('venus');
    expect(chain.bhukti.period.lord).toBe('rahu');
    // Elapsed measured against FULL notional spans, as classical tables state:
    expect(chain.mahadasa.elapsedFraction).toBeCloseTo(0.5, 6);
    // Rahu bhukti spans 43/120..61/120 of the maha; birth sits at 60/120:
    // (60-43)/(61-43) = 17/18 elapsed.
    expect(chain.bhukti.elapsedFraction).toBeCloseTo(17 / 18, 5);
    expect(chain.mahadasa.remaining.formatted).toBe('10y 0m 0d');
    // Remaining Rahu bhukti = 1/6 y = 2 months exactly under year/12 months.
    expect(chain.bhukti.remaining.formatted).toBe('0y 2m 0d');
  });

  it('reports a human-readable remaining span consistent with totalMs', () => {
    const chain = dasaChainAt(tree, new Date(BIRTH_MS + yearsToMs(2)));
    const r = chain.mahadasa.remaining;
    expect(r.totalMs).toBe(tree.mahadasas[0].end.getTime() - (BIRTH_MS + yearsToMs(2)));
    expect(r.formatted).toBe(`${r.years}y ${r.months}m ${r.days}d`);
    expect(r.years).toBe(5);
  });

  it('throws outside the computed span', () => {
    expect(() => dasaChainAt(tree, new Date(BIRTH_MS - 1))).toThrow(RangeError);
    const last = tree.mahadasas[tree.mahadasas.length - 1];
    expect(() => dasaChainAt(tree, last.end)).toThrow(RangeError);
  });

  it('explains the chain with all four lords as factors', () => {
    const chain = dasaChainAt(tree, BIRTH);
    expect(chain.explanation.factors).toHaveLength(4);
    expect(chain.explanation.factors[0]).toContain('Ketu');
    expect(chain.explanation.confidence).toBe(1);
  });
});

describe('dasaTimeline', () => {
  const tree = vimshottariDasa(ASHWINI_ZERO, BIRTH);
  const END = new Date(BIRTH_MS + yearsToMs(120));

  it('mahadasa level over the full span: 9 ordered entries, correct statuses', () => {
    const ref = new Date(BIRTH_MS + yearsToMs(8)); // inside Venus (7..27y)
    const tl = dasaTimeline(tree, BIRTH, END, 'mahadasa', ref);
    expect(tl.entries).toHaveLength(9);
    expect(tl.entries.map((e) => e.status)).toEqual([
      'past', 'current', 'future', 'future', 'future',
      'future', 'future', 'future', 'future',
    ]);
    for (let i = 1; i < tl.entries.length; i++) {
      expect(tl.entries[i].period.start.getTime())
        .toBe(tl.entries[i - 1].period.end.getTime());
    }
  });

  it('bhukti level over the first two years: Ketu/K,V,S,M bhuktis overlap', () => {
    // Ketu maha bhukti ends (years): Ketu .4083, Venus 1.575, Sun 1.925, Moon 2.508.
    const tl = dasaTimeline(tree, BIRTH, new Date(BIRTH_MS + yearsToMs(2)), 'bhukti', BIRTH);
    expect(tl.entries.map((e) => e.period.lord)).toEqual(['ketu', 'venus', 'sun', 'moon']);
    expect(tl.entries.map((e) => e.status)).toEqual(['current', 'future', 'future', 'future']);
    expect(tl.entries.every((e) => e.period.level === 'bhukti')).toBe(true);
  });

  it('pratyantara level over a month expands three levels deep and stays ordered', () => {
    const tl = dasaTimeline(
      tree, BIRTH, new Date(BIRTH_MS + 30 * 86_400_000), 'pratyantara', BIRTH,
    );
    expect(tl.entries.length).toBeGreaterThan(1);
    expect(tl.entries.every((e) => e.period.level === 'pratyantara')).toBe(true);
    expect(tl.entries[0].status).toBe('current');
    expect(tl.entries[0].period.lord).toBe('ketu'); // Ketu/Ketu/Ketu/Ketu at birth
    for (let i = 1; i < tl.entries.length; i++) {
      expect(tl.entries[i].period.start.getTime())
        .toBe(tl.entries[i - 1].period.end.getTime());
      expect(tl.entries[i].status).toBe('future');
    }
  });

  it('reference date outside the window still classifies correctly', () => {
    const refFarFuture = new Date(BIRTH_MS + yearsToMs(200));
    const tl = dasaTimeline(tree, BIRTH, END, 'mahadasa', refFarFuture);
    expect(tl.entries.every((e) => e.status === 'past')).toBe(true);
  });

  it('rejects an empty or inverted window', () => {
    expect(() => dasaTimeline(tree, BIRTH, BIRTH, 'mahadasa', BIRTH)).toThrow(RangeError);
    expect(() => dasaTimeline(tree, END, BIRTH, 'mahadasa', BIRTH)).toThrow(RangeError);
  });

  it('carries an Explanation naming the level in Tamil and English', () => {
    const tl = dasaTimeline(tree, BIRTH, END, 'mahadasa', BIRTH);
    expect(tl.explanation.method).toContain('Mahadasa');
    expect(tl.explanation.method).toContain('மகா திசை');
  });
});

describe('determinism', () => {
  it('identical inputs produce identical trees (no hidden clock reads)', () => {
    const a = vimshottariDasa(BHARANI_HALF, BIRTH);
    const b = vimshottariDasa(BHARANI_HALF, new Date(BIRTH_MS));
    expect(a.mahadasas.map((m) => [m.lord, m.start.getTime(), m.end.getTime()]))
      .toEqual(b.mahadasas.map((m) => [m.lord, m.start.getTime(), m.end.getTime()]));
    const chainA = dasaChainAt(a, new Date(BIRTH_MS + yearsToMs(42)));
    const chainB = dasaChainAt(b, new Date(BIRTH_MS + yearsToMs(42)));
    expect(chainA.pratyantara.period.start.getTime())
      .toBe(chainB.pratyantara.period.start.getTime());
  });
});
