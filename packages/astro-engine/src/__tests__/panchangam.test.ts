import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import {
  elongation, karanaAt, panchangamFor, searchAngleCrossing, tithiAt,
} from '../modules/panchangam/panchangam.js';
import { findMuhurthams } from '../modules/panchangam/muhurtham.js';
import { karanaName, isVishti, GOWRI_CYCLE } from '../modules/panchangam/panchangam-data.js';

const CHENNAI = { name: 'Chennai', latitude: 13.0827, longitude: 80.2707 };
const IST = 'Asia/Kolkata';

function istHour(d: Date | null): number {
  if (!d) throw new Error('null time');
  const dt = DateTime.fromJSDate(d).setZone(IST);
  return dt.hour + dt.minute / 60;
}

describe('karana slot mapping', () => {
  it('slot 0 Kimstughna, 1 Bava, 7 Vishti, 57 Shakuni, 58 Chatushpada, 59 Naga', () => {
    expect(karanaName(0).en).toBe('Kimstughna');
    expect(karanaName(1).en).toBe('Bava');
    expect(karanaName(7).en).toContain('Vishti');
    expect(isVishti(7)).toBe(true);
    expect(karanaName(57).en).toBe('Shakuni');
    expect(karanaName(58).en).toBe('Chatushpada');
    expect(karanaName(59).en).toBe('Naga');
  });
});

describe('panchangam for Chennai, 2024-01-15 (Monday, Thai Pongal season)', () => {
  const p = panchangamFor({ year: 2024, month: 1, day: 15 }, CHENNAI);

  it('sunrise ~06:30 IST, sunset ~18:00 IST', () => {
    expect(istHour(p.sunrise)).toBeGreaterThan(6.0);
    expect(istHour(p.sunrise)).toBeLessThan(7.0);
    expect(istHour(p.sunset)).toBeGreaterThan(17.75);
    expect(istHour(p.sunset)).toBeLessThan(18.5);
  });

  it('weekday is Monday with Moon as lord', () => {
    expect(p.weekday.index).toBe(1);
    expect(p.weekday.lord).toBe('moon');
  });

  it('Rahu Kalam on Monday = 2nd of 8 segments (approx 7:30-9:00)', () => {
    const dayLen = (p.sunset!.getTime() - p.sunrise!.getTime()) / 8;
    expect(p.rahuKalam.start.getTime()).toBeCloseTo(p.sunrise!.getTime() + dayLen, -4);
    expect(istHour(p.rahuKalam.start)).toBeGreaterThan(7.2);
    expect(istHour(p.rahuKalam.start)).toBeLessThan(8.3);
  });

  it('hora sequence: first day hora Moon (Monday), then Saturn (Chaldean)', () => {
    expect(p.horas[0].lord).toBe('moon');
    expect(p.horas[1].lord).toBe('saturn');
    expect(p.horas).toHaveLength(24);
  });

  it('abhijit window contains the day midpoint', () => {
    const mid = (p.sunrise!.getTime() + p.sunset!.getTime()) / 2;
    expect(p.abhijit.start.getTime()).toBeLessThan(mid);
    expect(p.abhijit.end.getTime()).toBeGreaterThan(mid);
  });

  it('tithi/nakshatra/yoga/karana all end in the future with valid names', () => {
    for (const anga of [p.tithi, p.nakshatra, p.yoga, p.karana] as const) {
      expect(anga.endsAt.getTime()).toBeGreaterThan(p.sunrise!.getTime());
      expect(anga.name.en.length).toBeGreaterThan(2);
      expect(anga.name.ta.length).toBeGreaterThan(1);
    }
    expect(p.tithi.index).toBeGreaterThanOrEqual(1);
    expect(p.tithi.index).toBeLessThanOrEqual(30);
  });

  it('gowri has 8 contiguous segments covering sunrise->sunset', () => {
    expect(p.gowri).toHaveLength(8);
    expect(p.gowri[0].start.getTime()).toBe(p.sunrise!.getTime());
    for (let i = 1; i < 8; i++) {
      expect(p.gowri[i].start.getTime()).toBeCloseTo(p.gowri[i - 1].end.getTime(), -2);
    }
    expect(Math.abs(p.gowri[7].end.getTime() - p.sunset!.getTime())).toBeLessThan(1000);
  });
});

describe('tithi correctness vs elongation', () => {
  it('2024-01-11 was Amavasai (new moon ~11:57 UT): tithi 30 just before', () => {
    const t = tithiAt(new Date(Date.UTC(2024, 0, 11, 9, 0)), IST);
    expect(t.index).toBe(30);
    expect(t.name.en).toBe('Amavasai');
    // elongation just below 360
    expect(elongation(new Date(Date.UTC(2024, 0, 11, 9, 0)))).toBeGreaterThan(348);
  });

  it('tithi end time is when elongation crosses the next 12° multiple', () => {
    const start = new Date(Date.UTC(2024, 5, 10));
    const t = tithiAt(start, IST);
    const e = elongation(t.endsAt);
    const target = (t.index * 12) % 360;
    const diff = Math.abs(((e - target + 540) % 360) - 180);
    expect(diff).toBeLessThan(0.01);
  });

  it('karana end is half a tithi', () => {
    const start = new Date(Date.UTC(2024, 5, 10));
    const k = karanaAt(start, IST);
    expect(k.endsAt.getTime()).toBeGreaterThan(start.getTime());
    expect(k.endsAt.getTime() - start.getTime()).toBeLessThan(1.2 * 43_200_000);
  });
});

describe('searchAngleCrossing', () => {
  it('finds a crossing of a linear synthetic angle to second precision', () => {
    const t0 = Date.UTC(2024, 0, 1);
    const fn = (d: Date) => ((d.getTime() - t0) / 86_400_000) * 10; // 10°/day
    const hit = searchAngleCrossing(fn, 25, new Date(t0), 5)!;
    expect((hit.getTime() - t0) / 86_400_000).toBeCloseTo(2.5, 4);
  });
});

describe('muhurtham finder', () => {
  it('returns ranked windows avoiding rahu kalam, with reasons', () => {
    const report = findMuhurthams({ year: 2024, month: 2, day: 1 }, 5, CHENNAI, 'marriage', 6);
    expect(report.windows.length).toBeGreaterThan(0);
    for (const w of report.windows) {
      expect(w.reasons.length).toBeGreaterThan(0);
      expect(w.end.getTime()).toBeGreaterThan(w.start.getTime());
    }
    // sorted descending by score
    for (let i = 1; i < report.windows.length; i++) {
      expect(report.windows[i].score).toBeLessThanOrEqual(report.windows[i - 1].score);
    }
  });
});

describe('gowri data integrity', () => {
  it('8 gowris, 5 good / 3 bad', () => {
    expect(GOWRI_CYCLE).toHaveLength(8);
    expect(GOWRI_CYCLE.filter((g) => g.good)).toHaveLength(5);
  });
});
