import { describe, expect, it } from 'vitest';
import { GRAHAS } from '../core/constants.js';
import { gochara, planetTransit, sadeSati, transitSnapshot, GOCHARA_FAVOURABLE } from '../modules/transits.js';
import { GRAHA_REMEDIES, DOSHA_REMEDIES, remediesFor } from '../modules/remedies.js';
import { luckyFactors, PLANET_NUMBER } from '../modules/lucky.js';
import { mkChart } from '../testing/factory.js';

const AT = new Date(Date.UTC(2024, 5, 15));

describe('transit snapshot', () => {
  const snap = transitSnapshot(AT);
  it('returns all 12 planets with valid sidereal positions', () => {
    expect(snap).toHaveLength(12);
    for (const p of snap) {
      expect(p.siderealLongitude).toBeGreaterThanOrEqual(0);
      expect(p.siderealLongitude).toBeLessThan(360);
    }
  });
  it('gochara classifies every graha with favourability + vedha check', () => {
    const report = gochara(3, snap, AT);
    expect(report.entries).toHaveLength(9);
    for (const e of report.entries) {
      expect(e.houseFromMoon).toBeGreaterThanOrEqual(1);
      expect(e.houseFromMoon).toBeLessThanOrEqual(12);
      expect(e.favourable).toBe(GOCHARA_FAVOURABLE[e.planet].includes(e.houseFromMoon));
      if (e.effective === 'good') expect(e.favourable).toBe(true);
    }
  });
});

describe('sade sati', () => {
  const snap = transitSnapshot(AT);
  const saturn = snap.find((p) => p.id === 'saturn')!;
  it('active exactly for moons 12/1/2 from transit Saturn', () => {
    // moon sign such that saturn is 1st from it => moon = saturn's sign
    const active = sadeSati(saturn.rasi, snap, AT);
    expect(active.active).toBe(true);
    expect(active.phase).toBe(2);
    expect(active.endsAt).not.toBeNull();
    // saturn 6th from moon => inactive
    const inactive = sadeSati((saturn.rasi + 7) % 12, snap, AT);
    expect(inactive.active).toBe(false);
  });
  it('sign exit date is in the future and within ~3 years', () => {
    const r = sadeSati(saturn.rasi, snap, AT);
    expect(r.currentSignExit).not.toBeNull();
    const years = (r.currentSignExit!.getTime() - AT.getTime()) / (365.25 * 86400000);
    expect(years).toBeGreaterThan(0);
    expect(years).toBeLessThan(3.3);
  });
});

describe('planet transit report', () => {
  it('jupiter transit gives house, verdict and next sign entry', () => {
    const snap = transitSnapshot(AT);
    const r = planetTransit('jupiter', 0, snap, AT);
    expect(r.houseFromMoon).toBeGreaterThanOrEqual(1);
    expect(r.nextSignEntry).not.toBeNull();
    const years = (r.nextSignEntry!.getTime() - AT.getTime()) / (365.25 * 86400000);
    expect(years).toBeLessThan(1.6);
  });
});

describe('remedies', () => {
  it('all nine grahas have complete remedy records', () => {
    for (const g of GRAHAS) {
      const r = GRAHA_REMEDIES[g];
      expect(r.temple.name.en.length).toBeGreaterThan(3);
      expect(r.temple.name.ta.length).toBeGreaterThan(1);
      expect(r.mantra.text).toContain('Namaha');
      expect(r.gemstone.caution.length).toBeGreaterThan(10);
      expect(r.charity.length).toBeGreaterThan(0);
    }
  });
  it('prioritises doshas over weak grahas, dasa lord boosted', () => {
    const recs = remediesFor({ weakPlanets: ['saturn', 'moon'], doshaKeys: ['chevvai'], dasaLord: 'saturn' });
    expect(recs[0].targetType).toBe('dosha');
    const saturnRec = recs.find((r) => r.target === 'saturn')!;
    const moonRec = recs.find((r) => r.target === 'moon')!;
    expect(saturnRec.priority).toBeGreaterThan(moonRec.priority);
  });
  it('every dosha remedy has temples listed', () => {
    for (const [, v] of Object.entries(DOSHA_REMEDIES)) {
      expect(v.temples.length).toBeGreaterThan(0);
      expect(v.ta.length).toBeGreaterThan(5);
    }
  });
});

describe('lucky factors', () => {
  it('deterministic and chart-derived', () => {
    const chart = mkChart(10, {}); // Mesham lagna -> lagna lord Mars -> number 9
    const l1 = luckyFactors(chart);
    const l2 = luckyFactors(chart);
    expect(l1.numbers).toEqual(l2.numbers);
    expect(l1.numbers.some((n) => n.value === PLANET_NUMBER.mars)).toBe(true);
    expect(l1.gemstone.caution.length).toBeGreaterThan(5);
    expect(l1.explanation.factors.length).toBeGreaterThanOrEqual(4);
  });
});
