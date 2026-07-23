import { describe, expect, it } from 'vitest';
import { detectYogas } from '../modules/yogas.js';
import { mkChart } from '../testing/factory.js';

const keys = (chart: ReturnType<typeof mkChart>) => detectYogas(chart).map((y) => y.key);

describe('Gajakesari', () => {
  it('present when Jupiter is in a kendra from Moon; absent in the 5th', () => {
    // Moon 10° Mesham, Jupiter 15° Kadagam => 4th from Moon.
    const hit = mkChart(5, { moon: 10, jupiter: 105 });
    expect(keys(hit)).toContain('gajakesari');
    // Jupiter 5th from Moon => no yoga.
    const miss = mkChart(5, { moon: 10, jupiter: 135 });
    expect(keys(miss)).not.toContain('gajakesari');
  });
});

describe('Budha-Aditya', () => {
  it('Sun+Mercury same sign; deep combustion weakens it', () => {
    const wide = mkChart(0, { sun: 100, mercury: 112 });
    const found = detectYogas(wide).find((y) => y.key === 'budha_aditya')!;
    expect(found).toBeDefined();
    const deep = mkChart(0, { sun: 100, mercury: 101 });
    const foundDeep = detectYogas(deep).find((y) => y.key === 'budha_aditya')!;
    expect(foundDeep.strength).toBeLessThan(found.strength);
    const miss = mkChart(0, { sun: 100, mercury: 135 });
    expect(keys(miss)).not.toContain('budha_aditya');
  });
});

describe('Pancha Mahapurusha', () => {
  it('Sasa: exalted Saturn in kendra from lagna', () => {
    // Lagna Kadagam (95). Saturn 20° Thulam (200) = 4th house, exalted.
    const chart = mkChart(95, { saturn: 200 });
    const sasa = detectYogas(chart).find((y) => y.key === 'sasa');
    expect(sasa).toBeDefined();
    expect(sasa!.strength).toBeGreaterThan(0.9);
  });
  it('no Sasa when Saturn is in a kendra but not own/exalted', () => {
    // Saturn in Mesham (debilitated) in kendra.
    const chart = mkChart(95, { saturn: 15 });
    expect(keys(chart)).not.toContain('sasa');
  });
  it('Hamsa: Jupiter own-sign in kendra', () => {
    // Lagna Meenam (340). Jupiter in Dhanusu 250 = 10th house, own sign.
    const chart = mkChart(340, { jupiter: 250 });
    expect(keys(chart)).toContain('hamsa');
  });
});

describe('Vipareeta Raja', () => {
  it('Harsha: 6th lord placed in the 8th', () => {
    // Lagna Mesham (10). 6th house = Kanni, lord Mercury. 8th house = Viruchigam (210-240).
    const chart = mkChart(10, { mercury: 220 });
    const v = detectYogas(chart).find((y) => y.key === 'vipareeta_harsha');
    expect(v).toBeDefined();
    expect(v!.housesInvolved).toContain(8);
  });
});

describe('Neecha Bhanga', () => {
  it('debilitated Sun cancelled by dispositor Venus in kendra from lagna', () => {
    // Lagna Mesham (10). Sun 190 (Thulam) debilitated; dispositor Venus placed
    // in Kadagam (100) = 4th from lagna => cancellation.
    const chart = mkChart(10, { sun: 190, venus: 100 });
    expect(keys(chart)).toContain('neecha_bhanga_sun');
  });
  it('no cancellation when dispositor is in an apoklima far house', () => {
    // Venus in 3rd house (Mithunam, 70) — not kendra from lagna (Mesham) nor from Moon (215 Thulam->Mithunam is 9th).
    const chart = mkChart(10, { sun: 190, venus: 70, moon: 215 });
    expect(keys(chart)).not.toContain('neecha_bhanga_sun');
  });
});

describe('Parivartana', () => {
  it('Maha: exchange between lagna lord and 5th lord (Mesham lagna: Mars<->Sun)', () => {
    // Lagna Mesham. Mars in Simmam (5th), Sun in Mesham (1st) => exchange 1 <-> 5.
    const chart = mkChart(10, { mars: 125, sun: 15 });
    const p = detectYogas(chart).find((y) => y.key === 'parivartana_mars-sun');
    expect(p).toBeDefined();
    expect(p!.name.en).toContain('Maha');
  });
  it('Dainya when a dusthana is involved', () => {
    // Lagna Mesham. Mars in Kanni (6th, Mercury's), Mercury in Viruchigam (8th, Mars's).
    const chart = mkChart(10, { mars: 160, mercury: 220 });
    const p = detectYogas(chart).find((y) => y.key === 'parivartana_mars-mercury');
    expect(p).toBeDefined();
    expect(p!.name.en).toContain('Dainya');
  });
});

describe('Raja & Dhana yogas', () => {
  it('kendra lord + trikona lord conjunction => raja yoga', () => {
    // Lagna Simmam (130): 9th lord Mars (Mesham), 10th lord Venus (Rishabam).
    // 4th lord Mars too... use 5th lord Jupiter (Dhanusu) with 4th... simpler:
    // 9th lord Mars conjunct 7th lord Saturn (Kumbam) — Mars kendra? no.
    // Take lagna Kadagam (100): kendra lords: Moon(1), Venus(4 Thulam), Saturn(7 Magaram), Mars(10 Mesham);
    // trikona lords: Moon(1), Mars(5 Viruchigam), Jupiter(9 Meenam).
    // Venus (kendra-4) conjunct Jupiter (trikona-9) in one sign => raja.
    const chart = mkChart(100, { venus: 341, jupiter: 345 });
    expect(keys(chart).some((k) => k.startsWith('raja_'))).toBe(true);
  });
  it('2nd/11th lord with 9th lord association => dhana yoga', () => {
    // Lagna Mesham: 2nd lord Venus, 9th lord Jupiter conjunct in Kumbam.
    const chart = mkChart(10, { venus: 311, jupiter: 315 });
    expect(keys(chart).some((k) => k.startsWith('dhana_'))).toBe(true);
  });
});

describe('Kartari', () => {
  it('benefics on both sides of lagna => Shubha Kartari', () => {
    // Lagna Simmam (130): Jupiter in Kanni (2nd, 155), Venus in Kadagam (12th, 100).
    const chart = mkChart(130, { jupiter: 155, venus: 100, moon: 40, sun: 10, mercury: 130, mars: 250, saturn: 280 });
    expect(keys(chart)).toContain('shubha_kartari');
  });
});

describe('Vargottama lagna', () => {
  it('first navamsa of chara lagna is vargottama', () => {
    const chart = mkChart(1.5, {});
    expect(keys(chart)).toContain('vargottama_lagna');
  });
});

describe('output contract', () => {
  it('every detected yoga carries an explanation with factors and 0..1 strength', () => {
    const results = detectYogas(mkChart(100, { venus: 341, jupiter: 345 }));
    for (const y of results) {
      expect(y.strength).toBeGreaterThan(0);
      expect(y.strength).toBeLessThanOrEqual(1);
      expect(y.explanation.method.length).toBeGreaterThan(10);
      expect(y.explanation.factors.length).toBeGreaterThan(0);
      expect(y.name.ta.length).toBeGreaterThan(1);
    }
  });
});
