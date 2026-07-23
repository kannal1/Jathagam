import { describe, expect, it } from 'vitest';
import { detectSamyoga } from '../modules/samyoga.js';
import { mkChart } from '../testing/factory.js';

const byKey = (chart: ReturnType<typeof mkChart>) => {
  const map = new Map(detectSamyoga(chart).map((r) => [r.key, r]));
  return (k: string) => map.get(k as never)!;
};

describe('pair rules (இணைவு அல்லது பார்வை)', () => {
  it('Guru + Sukran conjunction fires rule 1 with bad polarity', () => {
    const get = byKey(mkChart(10, { jupiter: 100, venus: 105, saturn: 40, moon: 250, mars: 130, mercury: 315 }, { sparse: false }));
    const r = get('guru_sukra_dosha');
    expect(r.present).toBe(true);
    expect(r.polarity).toBe('bad');
    expect(r.associations[0].how).toBe('conjunction');
    expect(r.effect.ta).toContain('கெடு பலன்');
  });

  it('Sani aspecting Chandran (7th drishti) fires rule 2', () => {
    // Saturn 10° Mesham aspects its 7th = Thulam; Moon at 190° (Thulam).
    const chart = mkChart(10, { saturn: 10, moon: 190, jupiter: 250, venus: 130, mars: 340, mercury: 70 });
    const r = byKey(chart)('sani_chandra_dosha');
    expect(r.present).toBe(true);
    expect(r.associations[0].how).toBe('aspect');
    expect(r.effect.en).toContain('toil');
  });

  it('Sevvai + Budhan conjunction fires rule 3 (mental agitation)', () => {
    const chart = mkChart(10, { mars: 130, mercury: 135, saturn: 40, moon: 250, jupiter: 280, venus: 15 });
    const r = byKey(chart)('sevvai_budha_dosha');
    expect(r.present).toBe(true);
    expect(r.effect.ta).toContain('மன கலக்க');
  });

  it('pair rules absent when no conjunction/aspect connects them', () => {
    // Jupiter Mesham(25), Venus Mithunam(70): Jupiter aspects Simmam/Thulam/Dhanusu;
    // Venus aspects Dhanusu. No contact.
    const chart = mkChart(10, { jupiter: 25, venus: 70, saturn: 40, moon: 15, mars: 20, mercury: 315, sun: 10 });
    expect(byKey(chart)('guru_sukra_dosha').present).toBe(false);
  });
});

describe('group purity rules (தூய கூட்டு யோகம்)', () => {
  // Deva group (Sun, Moon, Mars, Jupiter) all conjunct in Mesham; every other
  // graha placed so that NO association touches the group either way.
  const pureDevaChart = mkChart(10, {
    sun: 10, moon: 15, mars: 20, jupiter: 25,
    saturn: 40,    // Rishabam: aspects Kadagam/Viruchigam/Kumbam — misses Mesham
    venus: 70,     // Mithunam: aspects Dhanusu
    mercury: 315,  // Kumbam: aspects Simmam
    rahu: 340,     // Meenam: aspects Kadagam/Kanni/Viruchigam
    ketu: 160,     // Kanni: aspects Magaram/Meenam/Rishabam
  });

  it('rule 4: pure deva group (Sun+Moon+Mars+Jupiter) => yogam with 4 participants', () => {
    const r = byKey(pureDevaChart)('deva_group_yoga');
    expect(r.present).toBe(true);
    expect(r.participants.sort()).toEqual(['jupiter', 'mars', 'moon', 'sun']);
    expect(r.strength).toBeGreaterThanOrEqual(0.9);
    expect(r.brokenBy).toHaveLength(0);
  });

  it('rule 4 breaks when an outsider aspects a participating member', () => {
    // Move Saturn to Kadagam (100): Saturn 10th drishti = Kadagam+9 = Mesham → contaminates.
    const chart = mkChart(10, {
      sun: 10, moon: 15, mars: 20, jupiter: 25,
      saturn: 100, venus: 70, mercury: 315, rahu: 340, ketu: 160,
    });
    const r = byKey(chart)('deva_group_yoga');
    expect(r.present).toBe(false);
    expect(r.brokenBy.length).toBeGreaterThan(0);
    expect(r.brokenBy.some((x) => x.a === 'saturn' || x.b === 'saturn')).toBe(true);
  });

  it('rule 5: asura group broken by Ketu aspecting Saturn in the pure-deva chart', () => {
    // In pureDevaChart, Saturn↔Mercury associate (Saturn aspects Kumbam), but
    // Ketu (Kanni) aspects Rishabam where Saturn sits → purity broken.
    const r = byKey(pureDevaChart)('asura_group_yoga');
    expect(r.present).toBe(false);
    expect(r.brokenBy.some((x) => (x.a === 'ketu' && x.b === 'saturn') || (x.a === 'saturn' && x.b === 'ketu'))).toBe(true);
  });

  it('rule 5 fires for a clean asura pair with no outside contact', () => {
    // Saturn+Venus conjunct in Rishabam (participants). Every other graha is
    // placed so no association reaches them either way:
    //  - Saturn/Venus aspect only Kadagam/Viruchigam/Kumbam (all empty);
    //  - Sun/Moon/Mercury in Kanni aspect only Meenam (empty);
    //  - Mars in Dhanusu aspects Meenam/Mithunam/Kadagam (no participants);
    //  - Jupiter in Mithunam aspects Thulam/Dhanusu/Kumbam (no participants);
    //  - Rahu in Mesham aspects Simmam/Thulam/Dhanusu (no participants; Rahu
    //    stays a NON-participant, so purity is judged only for Saturn/Venus);
    //  - Ketu in Thulam aspects Kumbam/Mesham/Mithunam — never Rishabam.
    const chart = mkChart(130, {
      saturn: 40, venus: 45,
      sun: 160, moon: 165, mercury: 155,
      mars: 250, jupiter: 70,
      rahu: 5, ketu: 185,
    }, { sparse: false });
    const r = byKey(chart)('asura_group_yoga');
    expect(r.present).toBe(true);
    expect(r.participants.sort()).toEqual(['saturn', 'venus']);
    expect(r.polarity).toBe('good');
    expect(r.strength).toBeCloseTo(0.6, 5);
  });
});

describe('output contract', () => {
  it('always returns all five rules with bilingual names and explanations', () => {
    const results = detectSamyoga(mkChart(10, {}));
    expect(results).toHaveLength(5);
    for (const r of results) {
      expect(r.name.ta.length).toBeGreaterThan(3);
      expect(r.effect.ta.length).toBeGreaterThan(3);
      expect(r.explanation.method.length).toBeGreaterThan(20);
      expect(typeof r.present).toBe('boolean');
    }
  });
});
