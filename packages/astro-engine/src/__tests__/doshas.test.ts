import { describe, expect, it } from 'vitest';
import {
  chevvaiDosham, detectDoshas, kalaSarpaDosham, kemadrumaDosham, sadeSatiAtBirth,
} from '../modules/doshas.js';
import { mkChart } from '../testing/factory.js';

describe('Chevvai dosham', () => {
  it('Mars in 7th from lagna => present with high severity', () => {
    // Lagna Mesham(10), Mars in Thulam(190) = 7th. Moon/Venus placed away from
    // dosham houses; keep Jupiter away from aspect/conjunction to avoid cancellation.
    // Jupiter aspects 5,7,9 from its sign; put Jupiter in Simmam(125): aspects
    // Dhanusu(9th=vipareet?), from Simmam 5th=Dhanusu, 7th=Kumbam, 9th=Mesham — not Thulam. OK.
    const chart = mkChart(10, { mars: 190, moon: 45, venus: 75, jupiter: 125 });
    const d = chevvaiDosham(chart);
    expect(d.present).toBe(true);
    expect(d.cancelled).toBe(false);
    expect(d.severity).toBeGreaterThanOrEqual(0.8);
    expect(d.housesInvolved).toContain(7);
  });
  it('cancellation: Mars in own sign Viruchigam in the 8th', () => {
    // Lagna Mesham(10), Mars 220 (Viruchigam) = 8th house but own sign.
    const chart = mkChart(10, { mars: 220, moon: 45, venus: 75, jupiter: 125 });
    const d = chevvaiDosham(chart);
    expect(d.present).toBe(true);
    expect(d.cancelled).toBe(true);
    expect(d.severity).toBeLessThan(0.4);
  });
  it('absent when Mars is in 3/5/6/9/10/11', () => {
    // Mars in 10th (Magaram 285)? 10th is a dosham-free house in our list; but
    // Magaram would be exaltation cancellation anyway — use 5th (Simmam 130).
    // Mars 5th from lagna; 9th from Moon (Dhanusu); 6th from Venus (Meenam).
    const chart = mkChart(10, { mars: 130, moon: 250, venus: 340, jupiter: 250 });
    expect(chevvaiDosham(chart).present).toBe(false);
  });
});

describe('Kala Sarpa dosham', () => {
  it('complete: all 7 grahas on the Rahu side of the axis', () => {
    // Rahu 0°, Ketu 180°: put everyone in 10..170.
    const chart = mkChart(10, {
      rahu: 0, ketu: 180, sun: 20, moon: 50, mars: 80, mercury: 100,
      jupiter: 130, venus: 150, saturn: 170,
    });
    const d = kalaSarpaDosham(chart);
    expect(d.present).toBe(true);
    expect(d.severity).toBeGreaterThan(0.7);
    expect(d.name.en).toContain('Anantha'); // Rahu in lagna Mesham => house 1... lagna 10 => Mesham, Rahu 0 Mesham => house 1
  });
  it('broken by one planet on the other side => partial', () => {
    const chart = mkChart(10, {
      rahu: 0, ketu: 180, sun: 20, moon: 50, mars: 80, mercury: 100,
      jupiter: 130, venus: 150, saturn: 200,
    });
    const d = kalaSarpaDosham(chart);
    expect(d.present).toBe(true);
    expect(d.severity).toBeLessThan(0.6);
  });
  it('absent with balanced spread', () => {
    const chart = mkChart(10, {
      rahu: 0, ketu: 180, sun: 20, moon: 220, mars: 80, mercury: 260,
      jupiter: 130, venus: 300, saturn: 340,
    });
    expect(kalaSarpaDosham(chart).present).toBe(false);
  });
});

describe('Kemadruma dosham', () => {
  it('lonely Moon with no kendra support => present, uncancelled', () => {
    // Moon in Rishabam(40). 2nd/12th from Moon = Mithunam/Mesham: keep empty.
    // Other planets in 3/6/9 positions from Moon (not kendra): Kadagam(3rd)...
    // kendra from Moon = Rishabam, Simmam, Viruchigam, Kumbam. Avoid those.
    // Moon house from lagna: lagna Mesham => Moon in 2nd (not kendra). Jupiter
    // must not aspect Moon: Jupiter in Kanni(160) aspects 5,7,9 => Magaram,
    // Meenam, Rishabam — aspects Rishabam! Move Jupiter to Thulam(190):
    // aspects Kumbam, Mesham, Mithunam — safe.
    const chart = mkChart(10, {
      moon: 45, sun: 100, mercury: 100, venus: 160, mars: 190, jupiter: 190, saturn: 255,
    });
    const d = kemadrumaDosham(chart);
    expect(d.present).toBe(true);
    expect(d.cancelled).toBe(false);
  });
  it('cancelled when a planet sits in kendra from Moon', () => {
    // Same but Saturn in Kumbam (315) = 10th from Moon (kendra).
    const chart = mkChart(10, {
      moon: 45, sun: 100, mercury: 100, venus: 160, mars: 190, jupiter: 190, saturn: 315,
    });
    const d = kemadrumaDosham(chart);
    expect(d.present).toBe(true);
    expect(d.cancelled).toBe(true);
    expect(d.severity).toBeLessThan(0.3);
  });
  it('absent when Moon has a neighbour in the 2nd', () => {
    const chart = mkChart(10, { moon: 45, venus: 70 });
    expect(kemadrumaDosham(chart).present).toBe(false);
  });
});

describe('Sade Sati at birth', () => {
  it('Saturn 1st from Moon => phase 2 present', () => {
    const chart = mkChart(10, { moon: 45, saturn: 50 });
    const d = sadeSatiAtBirth(chart);
    expect(d.present).toBe(true);
  });
  it('Saturn 5th from Moon => absent', () => {
    const chart = mkChart(10, { moon: 45, saturn: 170 });
    expect(sadeSatiAtBirth(chart).present).toBe(false);
  });
});

describe('detectDoshas contract', () => {
  it('returns every dosha checked with explanations; present sorted first', () => {
    const results = detectDoshas(mkChart(10, {}));
    expect(results.length).toBeGreaterThanOrEqual(11);
    for (const d of results) {
      expect(d.explanation.method.length).toBeGreaterThan(10);
      expect(d.name.ta.length).toBeGreaterThan(1);
      expect(d.severity).toBeGreaterThanOrEqual(0);
      expect(d.severity).toBeLessThanOrEqual(1);
      if (!d.present) expect(d.severity).toBe(0);
    }
    const firstAbsent = results.findIndex((r) => !r.present);
    if (firstAbsent >= 0) {
      expect(results.slice(firstAbsent).every((r) => !r.present)).toBe(true);
    }
  });
});
