/**
 * Core validation against physical/astronomical invariants:
 * these only pass if the underlying math is genuinely correct.
 */
import { describe, expect, it } from 'vitest';
import { julianDayUt, resolveInstant } from '../core/time.js';
import {
  ayanamsaDegrees, gastHours, lunarNodeLongitude, searchLongitudeCrossing,
  searchRiseSet, tropicalPosition, trueObliquityDeg, longitudeSpeed,
} from '../core/ephemeris.js';
import { anglesTropical } from '../core/ascendant.js';
import { computeRasiChart } from '../core/chart.js';
import { angularSeparation, normalizeDegrees } from '../core/constants.js';
import { nakshatraOf } from '../core/nakshatra-data.js';

const J2000 = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));

describe('time scales', () => {
  it('JD of J2000.0 is exactly 2451545.0', () => {
    expect(julianDayUt(J2000)).toBeCloseTo(2451545.0, 9);
  });

  it('resolves Chennai timezone and converts to UTC (IST = UTC+5:30)', () => {
    const inst = resolveInstant({
      year: 1990, month: 5, day: 15, hour: 6, minute: 30,
      place: { latitude: 13.0827, longitude: 80.2707 },
    });
    expect(inst.timezone).toBe('Asia/Kolkata');
    expect(inst.utcOffsetMinutes).toBe(330);
    expect(inst.utcDate.toISOString()).toBe('1990-05-15T01:00:00.000Z');
  });
});

describe('ephemeris', () => {
  it('Sun tropical longitude at J2000 is ~280.46° (Capricorn area)', () => {
    const sun = tropicalPosition('sun', J2000);
    expect(sun.longitude).toBeGreaterThan(279.5);
    expect(sun.longitude).toBeLessThan(281.5);
  });

  it('Sun crosses 0° tropical at the 2020 March equinox (2020-03-20 03:50 UT)', () => {
    const eq = searchLongitudeCrossing('sun', 0, new Date(Date.UTC(2020, 2, 18)), 5);
    expect(eq).not.toBeNull();
    const diffMin = Math.abs(eq!.getTime() - Date.UTC(2020, 2, 20, 3, 50)) / 60000;
    expect(diffMin).toBeLessThan(10); // within 10 minutes of the published instant
  });

  it('Moon opposes Sun at the 2000-01-21 total lunar eclipse (04:44 UT)', () => {
    const t = new Date(Date.UTC(2000, 0, 21, 4, 44));
    const sun = tropicalPosition('sun', t).longitude;
    const moon = tropicalPosition('moon', t).longitude;
    expect(angularSeparation(moon, normalizeDegrees(sun + 180))).toBeLessThan(0.5);
  });

  it('planet speeds are physically plausible', () => {
    const t = new Date(Date.UTC(2024, 5, 15));
    const sunSpeed = longitudeSpeed('sun', t);
    const moonSpeed = longitudeSpeed('moon', t);
    expect(sunSpeed).toBeGreaterThan(0.93);
    expect(sunSpeed).toBeLessThan(1.03);
    expect(moonSpeed).toBeGreaterThan(11);
    expect(moonSpeed).toBeLessThan(15.5);
  });

  it('mean lunar node at J2000 matches Meeus polynomial constant', () => {
    expect(lunarNodeLongitude(J2000, 'mean')).toBeCloseTo(125.0445479, 2);
  });

  it('true node stays within 2° of mean node (Meeus terms sum < 1.97°)', () => {
    for (let m = 0; m < 24; m++) {
      const d = new Date(Date.UTC(2020, m, 15));
      const sep = angularSeparation(lunarNodeLongitude(d, 'true'), lunarNodeLongitude(d, 'mean'));
      expect(sep).toBeLessThan(2.0);
    }
  });

  it('true obliquity is ~23.436° in the modern era', () => {
    const eps = trueObliquityDeg(new Date(Date.UTC(2024, 0, 1)));
    expect(eps).toBeGreaterThan(23.42);
    expect(eps).toBeLessThan(23.45);
  });
});

describe('ayanamsa', () => {
  it('Lahiri at J2000 ~23.852°, ~24.19° in 2024', () => {
    expect(ayanamsaDegrees('lahiri', J2000)).toBeCloseTo(23.852, 1);
    expect(ayanamsaDegrees('lahiri', new Date(Date.UTC(2024, 0, 1)))).toBeCloseTo(24.188, 1);
  });

  it('True Chitrapaksha (Spica-based) agrees with Lahiri within 0.15°', () => {
    const d = new Date(Date.UTC(2020, 5, 1));
    const lahiri = ayanamsaDegrees('lahiri', d);
    const chitra = ayanamsaDegrees('true_chitrapaksha', d);
    expect(Math.abs(lahiri - chitra)).toBeLessThan(0.15);
  });
});

describe('ascendant (lagna)', () => {
  it('at sunrise the Sun sits on the ascendant (within 3°)', () => {
    // Chennai sunrise; the rising Sun must be at the eastern horizon = lagna.
    const rise = searchRiseSet('sun', 13.0827, 80.2707, 'rise', new Date(Date.UTC(2024, 2, 1)), 2);
    expect(rise).not.toBeNull();
    const asc = anglesTropical(rise!, 13.0827, 80.2707).ascendant;
    const sun = tropicalPosition('sun', rise!).longitude;
    expect(angularSeparation(asc, sun)).toBeLessThan(3);
  });

  it('ascendant advances through all 12 rasis in one sidereal day', () => {
    const start = new Date(Date.UTC(2024, 0, 1, 0, 0, 0));
    const seen = new Set<number>();
    for (let h = 0; h < 24 * 4; h++) {
      const t = new Date(start.getTime() + h * 15 * 60000);
      const asc = anglesTropical(t, 13.0827, 80.2707).ascendant;
      seen.add(Math.floor(asc / 30));
    }
    expect(seen.size).toBe(12);
  });

  it('GAST hours stay in [0,24)', () => {
    const g = gastHours(new Date());
    expect(g).toBeGreaterThanOrEqual(0);
    expect(g).toBeLessThan(24);
  });
});

describe('nakshatra mapping', () => {
  it('boundaries: 0°=Ashwini p1, 13°19.99=Ashwini p4, 13°20=Bharani p1, 359.99=Revati p4', () => {
    expect(nakshatraOf(0)).toMatchObject({ index: 0, pada: 1, lord: 'ketu' });
    expect(nakshatraOf(13.3332)).toMatchObject({ index: 0, pada: 4 });
    expect(nakshatraOf(13.3334)).toMatchObject({ index: 1, pada: 1, lord: 'venus' });
    expect(nakshatraOf(359.99)).toMatchObject({ index: 26, pada: 4, lord: 'mercury' });
    expect(nakshatraOf(93.4)).toMatchObject({ index: 7 }); // 93°24' -> Poosam
  });
});

describe('full chart assembly', () => {
  it('computes a complete, internally consistent chart', () => {
    const { time, chart } = computeRasiChart({
      year: 1990, month: 5, day: 15, hour: 6, minute: 30,
      place: { name: 'Chennai', latitude: 13.0827, longitude: 80.2707 },
    });
    expect(chart.planets).toHaveLength(12);
    expect(time.ayanamsaDegrees).toBeGreaterThan(23.6);
    expect(time.ayanamsaDegrees).toBeLessThan(23.9);
    for (const p of chart.planets) {
      expect(p.siderealLongitude).toBeGreaterThanOrEqual(0);
      expect(p.siderealLongitude).toBeLessThan(360);
      expect(p.rasi).toBe(Math.floor(p.siderealLongitude / 30));
      expect(normalizeDegrees(p.tropicalLongitude - p.siderealLongitude)).toBeCloseTo(
        normalizeDegrees(time.ayanamsaDegrees), 6,
      );
    }
    // Rahu and Ketu exactly opposite
    const rahu = chart.planets.find((p) => p.id === 'rahu')!;
    const ketu = chart.planets.find((p) => p.id === 'ketu')!;
    expect(angularSeparation(rahu.siderealLongitude, normalizeDegrees(ketu.siderealLongitude + 180))).toBeLessThan(1e-9);
    // occupants map covers every planet exactly once
    const total = Object.values(chart.occupants).flat();
    expect(total).toHaveLength(12);
  });
});
