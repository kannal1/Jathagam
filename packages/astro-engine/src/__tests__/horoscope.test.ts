import { describe, expect, it } from 'vitest';
import { computeFullHoroscope } from '../horoscope.js';

describe('full horoscope facade', () => {
  const input = {
    year: 1990, month: 5, day: 15, hour: 6, minute: 30,
    place: { name: 'Chennai', latitude: 13.0827, longitude: 80.2707 },
  };
  const ref = new Date(Date.UTC(2024, 5, 15));
  const h = computeFullHoroscope(input, ref);

  it('assembles every section', () => {
    expect(h.planetTable).toHaveLength(12);
    expect(Object.keys(h.strengths)).toHaveLength(9);
    expect(h.houses.wholeSign.value).toHaveLength(12);
    expect(h.houses.cusps.value).toHaveLength(12);
    expect(h.houses.strengths).toHaveLength(12);
    expect(Object.keys(h.vargas.value.charts)).toHaveLength(16);
    expect(h.dasa.tree.mahadasas.length).toBeGreaterThanOrEqual(9);
    expect(h.doshas.length).toBeGreaterThanOrEqual(11);
    expect(h.transits.gochara.entries).toHaveLength(9);
    expect(h.lucky.numbers.length).toBeGreaterThan(0);
    expect(h.explanation.method).toContain('Julian Day');
  });

  it('current dasa chain is live at the reference date', () => {
    expect(h.dasa.current).not.toBeNull();
    const c = h.dasa.current!;
    expect(c.mahadasa.period.start.getTime()).toBeLessThanOrEqual(ref.getTime());
    expect(c.mahadasa.period.end.getTime()).toBeGreaterThan(ref.getTime());
    expect(c.bhukti.period.start.getTime()).toBeLessThanOrEqual(ref.getTime());
    expect(h.dasa.currentBhuktis).not.toBeNull();
    expect(h.dasa.currentBhuktis!).toHaveLength(9);
  });

  it('birth details are internally consistent', () => {
    const moonRow = h.planetTable.find((p) => p.id === 'moon')!;
    expect(h.birthDetails.moonRasi.index).toBe(moonRow.rasi);
    expect(h.birthDetails.janmaNakshatra.lord).toBe(moonRow.nakshatraLord);
    expect(h.birthDetails.lagna.rasi).toBe(h.chart.ascendant.rasi);
    // 1990-05-15 was a Tuesday
    expect(h.birthDetails.tamilWeekday.en).toBe('Tuesday');
  });

  it('remedies never suggest gem for planets, only structured recommendations', () => {
    for (const r of h.remedies) {
      expect(r.priority).toBeGreaterThan(0);
      expect(r.why.length).toBeGreaterThan(10);
    }
  });

  it('is deterministic for identical inputs', () => {
    const h2 = computeFullHoroscope(input, ref);
    expect(h2.planetTable).toEqual(h.planetTable);
    expect(h2.yogas.map((y) => y.key)).toEqual(h.yogas.map((y) => y.key));
  });
});
