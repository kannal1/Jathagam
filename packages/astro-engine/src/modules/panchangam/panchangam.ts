/**
 * Panchangam — the five limbs of the Tamil almanac (tithi, nakshatra, yoga,
 * karana, vaara) plus rise/set times, the daily inauspicious periods
 * (Rahu Kalam, Yamagandam, Kuligai), horas, Abhijit muhurtham and the Gowri
 * panchangam, all computed from real Sun/Moon positions.
 *
 * Angular limbs are derived from apparent geocentric longitudes:
 *   tithi  = floor((moon - sun) / 12°) ; yoga = floor((moon + sun) / (360/27))
 *   karana = floor((moon - sun) / 6°) ; nakshatra from the SIDEREAL moon.
 * End instants are found by bisection on the relevant angle (~1 s precision).
 */
import { DateTime } from 'luxon';
import { WEEKDAY_LORDS, WEEKDAY_NAMES, NAKSHATRA_SPAN, normalizeDegrees } from '../../core/constants.js';
import { NAKSHATRAS, nakshatraOf } from '../../core/nakshatra-data.js';
import { ayanamsaDegrees, searchRiseSet, tropicalPosition } from '../../core/ephemeris.js';
import { resolveTimezone } from '../../core/time.js';
import type {
  AyanamsaSystem, Explanation, GeoPlace, GrahaId, LocalizedName,
} from '../../core/types.js';
import {
  AMAVASAI, FIXED_KARANAS, GOWRI_CYCLE, GOWRI_DAY_START, GowriInfo,
  HORA_SUCCESSION, INAUSPICIOUS_YOGAS, KULIGAI_SEGMENT, NITHYA_YOGA_NAMES,
  PAKSHA_NAMES, RAHU_KALAM_SEGMENT, TITHI_NAMES, YAMAGANDAM_SEGMENT,
  isVishti, karanaName,
} from './panchangam-data.js';

export interface TimeWindow {
  start: Date;
  end: Date;
  startLocal: string;
  endLocal: string;
}

export interface TithiInfo {
  /** 1..30 (1..15 valarpirai, 16..30 theipirai). */
  index: number;
  name: LocalizedName;
  paksha: 'shukla' | 'krishna';
  pakshaName: LocalizedName;
  endsAt: Date;
  endsAtLocal: string;
}

export interface AngaInfo {
  index: number;
  name: LocalizedName;
  inauspicious?: boolean;
  endsAt: Date;
  endsAtLocal: string;
}

export interface HoraInfo extends TimeWindow {
  lord: GrahaId;
  day: boolean;
}

export interface GowriSegment extends TimeWindow, GowriInfo {}

export interface Panchangam {
  dateLocal: string;
  place: GeoPlace;
  timezone: string;
  weekday: { index: number; name: LocalizedName; lord: GrahaId };
  sunrise: Date | null;
  sunset: Date | null;
  moonrise: Date | null;
  moonset: Date | null;
  sunriseLocal?: string;
  sunsetLocal?: string;
  moonriseLocal?: string;
  moonsetLocal?: string;
  tithi: TithiInfo;
  nakshatra: AngaInfo & { lord: GrahaId; pada: number };
  yoga: AngaInfo;
  karana: AngaInfo & { vishti: boolean };
  rahuKalam: TimeWindow;
  yamagandam: TimeWindow;
  kuligai: TimeWindow;
  abhijit: TimeWindow & { avoid: boolean };
  horas: HoraInfo[];
  gowri: GowriSegment[];
  explanation: Explanation;
}

const DAY_MS = 86_400_000;

function local(tz: string, d: Date | null): string | undefined {
  return d ? (DateTime.fromJSDate(d).setZone(tz).toISO() ?? undefined) : undefined;
}

function window(tz: string, start: Date, end: Date): TimeWindow {
  return { start, end, startLocal: local(tz, start)!, endLocal: local(tz, end)! };
}

/** Sun->Moon elongation in degrees [0,360) at an instant. */
export function elongation(date: Date): number {
  return normalizeDegrees(
    tropicalPosition('moon', date).longitude - tropicalPosition('sun', date).longitude,
  );
}

/** Moon+Sun combined longitude (for nithya yoga) in degrees [0,360). */
export function combinedLongitude(date: Date): number {
  return normalizeDegrees(
    tropicalPosition('moon', date).longitude + tropicalPosition('sun', date).longitude,
  );
}

/**
 * Find when `angleFn` (a monotonically increasing circular angle) next crosses
 * `target`, searching up to `limitDays`. Bisection to ~1 second.
 */
export function searchAngleCrossing(
  angleFn: (d: Date) => number,
  target: number,
  start: Date,
  limitDays: number,
): Date | null {
  const f = (d: Date) => {
    let diff = angleFn(d) - target;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    return diff;
  };
  const stepDays = 0.1;
  let t0 = start;
  let v0 = f(t0);
  for (let d = stepDays; d <= limitDays + 1e-9; d += stepDays) {
    const t1 = new Date(start.getTime() + d * DAY_MS);
    const v1 = f(t1);
    if (v0 < 0 && v1 >= 0) {
      let lo = t0.getTime();
      let hi = t1.getTime();
      for (let i = 0; i < 34; i++) {
        const mid = (lo + hi) / 2;
        if (f(new Date(mid)) < 0) lo = mid; else hi = mid;
      }
      return new Date((lo + hi) / 2);
    }
    t0 = t1;
    v0 = v1;
  }
  return null;
}

export function tithiAt(date: Date, tz: string): TithiInfo {
  const elong = elongation(date);
  const idx = Math.min(29, Math.floor(elong / 12)) + 1; // 1..30
  const paksha: 'shukla' | 'krishna' = idx <= 15 ? 'shukla' : 'krishna';
  const within = idx <= 15 ? idx : idx - 15;
  const name = within === 15
    ? (paksha === 'shukla' ? TITHI_NAMES[14] : AMAVASAI)
    : TITHI_NAMES[within - 1];
  const endsAt = searchAngleCrossing(elongation, (idx * 12) % 360, date, 2)
    ?? new Date(date.getTime() + DAY_MS);
  return { index: idx, name, paksha, pakshaName: PAKSHA_NAMES[paksha], endsAt, endsAtLocal: local(tz, endsAt)! };
}

export function nithyaYogaAt(date: Date, tz: string): AngaInfo {
  const span = 360 / 27;
  const combined = combinedLongitude(date);
  const idx = Math.min(26, Math.floor(combined / span));
  const endsAt = searchAngleCrossing(combinedLongitude, ((idx + 1) * span) % 360, date, 2)
    ?? new Date(date.getTime() + DAY_MS);
  return {
    index: idx, name: NITHYA_YOGA_NAMES[idx], inauspicious: INAUSPICIOUS_YOGAS.has(idx),
    endsAt, endsAtLocal: local(tz, endsAt)!,
  };
}

export function karanaAt(date: Date, tz: string): AngaInfo & { vishti: boolean } {
  const elong = elongation(date);
  const slot = Math.min(59, Math.floor(elong / 6));
  const endsAt = searchAngleCrossing(elongation, ((slot + 1) * 6) % 360, date, 1.5)
    ?? new Date(date.getTime() + DAY_MS / 2);
  return {
    index: slot, name: karanaName(slot), vishti: isVishti(slot),
    inauspicious: isVishti(slot) || slot === 57 || slot === 58 || slot === 59,
    endsAt, endsAtLocal: local(tz, endsAt)!,
  };
}

export function moonNakshatraAt(
  date: Date, tz: string, ayanamsa: AyanamsaSystem = 'lahiri',
): AngaInfo & { lord: GrahaId; pada: number } {
  const sidereal = (d: Date) =>
    normalizeDegrees(tropicalPosition('moon', d).longitude - ayanamsaDegrees(ayanamsa, d));
  const lon = sidereal(date);
  const nak = nakshatraOf(lon);
  const target = ((nak.index + 1) * NAKSHATRA_SPAN) % 360;
  const endsAt = searchAngleCrossing(sidereal, target, date, 2) ?? new Date(date.getTime() + DAY_MS);
  return {
    index: nak.index, name: NAKSHATRAS[nak.index].name, lord: nak.lord, pada: nak.pada,
    endsAt, endsAtLocal: local(tz, endsAt)!,
  };
}

/** Split [sunrise, sunset] into n equal windows and return the 1-based k-th. */
function daySegment(sunrise: Date, sunset: Date, n: number, k: number, tz: string): TimeWindow {
  const span = (sunset.getTime() - sunrise.getTime()) / n;
  const start = new Date(sunrise.getTime() + (k - 1) * span);
  return window(tz, start, new Date(start.getTime() + span));
}

/** Compute the full panchangam for a civil date at a place. */
export function panchangamFor(
  date: { year: number; month: number; day: number },
  place: GeoPlace,
  options: { ayanamsa?: AyanamsaSystem } = {},
): Panchangam {
  const tz = resolveTimezone(place);
  const midnight = DateTime.fromObject(
    { year: date.year, month: date.month, day: date.day }, { zone: tz },
  );
  if (!midnight.isValid) throw new Error(`invalid date: ${JSON.stringify(date)}`);
  const midnightUtc = midnight.toUTC().toJSDate();

  const sunrise = searchRiseSet('sun', place.latitude, place.longitude, 'rise', midnightUtc, 1.2, place.elevation ?? 0);
  const sunset = sunrise
    ? searchRiseSet('sun', place.latitude, place.longitude, 'set', sunrise, 1.2, place.elevation ?? 0)
    : null;
  const moonrise = searchRiseSet('moon', place.latitude, place.longitude, 'rise', midnightUtc, 1.2, place.elevation ?? 0);
  const moonset = searchRiseSet('moon', place.latitude, place.longitude, 'set', midnightUtc, 1.2, place.elevation ?? 0);

  // Panchangam limbs are read at sunrise (traditional convention).
  const ref = sunrise ?? new Date(midnightUtc.getTime() + DAY_MS / 4);
  const weekdayIndex = DateTime.fromJSDate(ref).setZone(tz).weekday % 7; // luxon: Mon=1..Sun=7 -> Sun=0
  const nextSunrise = searchRiseSet('sun', place.latitude, place.longitude, 'rise',
    new Date(ref.getTime() + 60_000), 1.5, place.elevation ?? 0);

  const sr = sunrise ?? midnightUtc;
  const ss = sunset ?? new Date(midnightUtc.getTime() + DAY_MS / 2);

  // Horas: 12 day (sunrise->sunset) + 12 night (sunset->next sunrise).
  const horas: HoraInfo[] = [];
  let lord = WEEKDAY_LORDS[weekdayIndex];
  const daySpan = (ss.getTime() - sr.getTime()) / 12;
  for (let i = 0; i < 12; i++) {
    const start = new Date(sr.getTime() + i * daySpan);
    horas.push({ ...window(tz, start, new Date(start.getTime() + daySpan)), lord, day: true });
    lord = HORA_SUCCESSION[lord];
  }
  const nightEnd = nextSunrise ?? new Date(ss.getTime() + DAY_MS / 2);
  const nightSpan = (nightEnd.getTime() - ss.getTime()) / 12;
  for (let i = 0; i < 12; i++) {
    const start = new Date(ss.getTime() + i * nightSpan);
    horas.push({ ...window(tz, start, new Date(start.getTime() + nightSpan)), lord, day: false });
    lord = HORA_SUCCESSION[lord];
  }

  // Gowri panchangam: 8 day segments, cycle start per weekday.
  const gowri: GowriSegment[] = [];
  for (let i = 0; i < 8; i++) {
    const info = GOWRI_CYCLE[(GOWRI_DAY_START[weekdayIndex] + i) % 8];
    gowri.push({ ...daySegment(sr, ss, 8, i + 1, tz), ...info });
  }

  // Abhijit: 1/15th of daylength centred on the sunrise/sunset midpoint.
  const noonMid = (sr.getTime() + ss.getTime()) / 2;
  const abhijitHalf = (ss.getTime() - sr.getTime()) / 30;
  const abhijit = {
    ...window(tz, new Date(noonMid - abhijitHalf), new Date(noonMid + abhijitHalf)),
    avoid: weekdayIndex === 3, // traditionally avoided on Wednesdays
  };

  const explanation: Explanation = {
    method: 'Tithi = 12° steps of Moon-Sun elongation; nithya yoga = 13°20\' steps of Moon+Sun; '
      + 'karana = 6° half-tithis; nakshatra from the sidereal Moon; all end-times found by '
      + 'bisection on real apparent longitudes. Sunrise/sunset from the astronomy engine with '
      + 'refraction; Rahu Kalam/Yamagandam/Kuligai = weekday-indexed eighths of daylight; '
      + 'horas = twelfths of day and night from the weekday lord in Chaldean succession; '
      + 'Gowri = weekday-rotated eight day-segments.',
    meaning: 'The day\'s quality for undertakings: auspicious limbs favour beginnings; '
      + 'Rahu Kalam, Yamagandam, Vishti karana and inauspicious yogas are avoided.',
    factors: ['Sun & Moon apparent longitudes', 'sunrise/sunset at the given coordinates', 'weekday'],
    confidence: 1,
  };

  return {
    dateLocal: midnight.toISODate() as string,
    place,
    timezone: tz,
    weekday: { index: weekdayIndex, name: WEEKDAY_NAMES[weekdayIndex], lord: WEEKDAY_LORDS[weekdayIndex] },
    sunrise, sunset, moonrise, moonset,
    sunriseLocal: local(tz, sunrise), sunsetLocal: local(tz, sunset),
    moonriseLocal: local(tz, moonrise), moonsetLocal: local(tz, moonset),
    tithi: tithiAt(ref, tz),
    nakshatra: moonNakshatraAt(ref, tz, options.ayanamsa ?? 'lahiri'),
    yoga: nithyaYogaAt(ref, tz),
    karana: karanaAt(ref, tz),
    rahuKalam: daySegment(sr, ss, 8, RAHU_KALAM_SEGMENT[weekdayIndex], tz),
    yamagandam: daySegment(sr, ss, 8, YAMAGANDAM_SEGMENT[weekdayIndex], tz),
    kuligai: daySegment(sr, ss, 8, KULIGAI_SEGMENT[weekdayIndex], tz),
    abhijit,
    horas,
    gowri,
    explanation,
  };
}
