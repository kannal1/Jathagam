/**
 * Time conversions: civil time -> UTC -> Julian Day, timezone resolution.
 *
 * - Timezone is resolved from coordinates via the IANA tz boundary database
 *   (tz-lookup), then Luxon applies the historically correct UTC offset
 *   (including old offsets such as India's pre-1942 +5:21:10 era rounding, DST, etc.).
 */
import { DateTime } from 'luxon';
// tz-lookup has no bundled types; it maps (lat, lon) -> IANA zone name.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import tzLookup from 'tz-lookup';
import type { BirthInput, GeoPlace } from './types.js';

export interface ResolvedInstant {
  utcDate: Date;
  timezone: string;
  utcOffsetMinutes: number;
  localIso: string;
}

/** Resolve the IANA timezone for a place (explicit timezone wins). */
export function resolveTimezone(place: GeoPlace): string {
  if (place.timezone) return place.timezone;
  return tzLookup(place.latitude, place.longitude) as string;
}

/** Convert local civil birth time to an exact UTC instant. */
export function resolveInstant(input: BirthInput): ResolvedInstant {
  const timezone = resolveTimezone(input.place);
  const dt = DateTime.fromObject(
    {
      year: input.year,
      month: input.month,
      day: input.day,
      hour: input.hour,
      minute: input.minute,
      second: input.second ?? 0,
    },
    { zone: timezone },
  );
  if (!dt.isValid) {
    throw new Error(`Invalid birth date/time: ${dt.invalidReason} ${dt.invalidExplanation ?? ''}`);
  }
  return {
    utcDate: dt.toUTC().toJSDate(),
    timezone,
    utcOffsetMinutes: dt.offset,
    localIso: dt.toISO() as string,
  };
}

/** Julian Day for a UTC instant (UT scale). JD 2451545.0 = 2000-01-01 12:00 UT. */
export function julianDayUt(utcDate: Date): number {
  return utcDate.getTime() / 86400000 + 2440587.5;
}

/** Inverse of julianDayUt. */
export function dateFromJulianDayUt(jd: number): Date {
  return new Date((jd - 2440587.5) * 86400000);
}

/** Julian centuries since J2000.0 for a UT Julian day. */
export function julianCenturiesUt(jdUt: number): number {
  return (jdUt - 2451545.0) / 36525.0;
}

/** Format decimal degrees as D°M'S". */
export function formatDms(deg: number, secondsDecimals = 0): string {
  const sign = deg < 0 ? '-' : '';
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = (mFloat - m) * 60;
  return `${sign}${d}°${String(m).padStart(2, '0')}'${s.toFixed(secondsDecimals).padStart(secondsDecimals > 0 ? 3 + secondsDecimals : 2, '0')}"`;
}
