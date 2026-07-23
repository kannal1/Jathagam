/**
 * Server-side service layer for the Next.js Route Handlers.
 *
 * This is the canonical Jothidam API when the app is deployed as a single
 * Next.js application (e.g. on Vercel). It validates input with zod and calls
 * the pure calculation / prediction engines directly — no separate backend
 * process. Runs on the Node.js runtime (the engines use Node built-ins).
 *
 * Profiles use a best-effort in-memory store: it works within a single warm
 * serverless instance but does NOT persist across cold starts. For durable
 * storage, point the client at the standalone Express+Prisma API instead
 * (NEXT_PUBLIC_API_URL), or add a hosted DB here.
 */
import { z } from 'zod';
import {
  computeFullHoroscope, computePorutham, findMuhurthams, panchangamFor,
  resolveTimezone, searchCities, NAKSHATRAS, RASIS,
} from '@jothidam/astro-engine';
import type { MuhurthamActivity } from '@jothidam/astro-engine';
import {
  answerQuestion, dateWiseTimeline, lifeTimeline, marriageProfile,
  periodicForecast, predictAll,
} from '@jothidam/prediction-engine';

export const placeSchema = z.object({
  name: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().optional(),
  elevation: z.number().optional(),
});

export const birthSchema = z.object({
  year: z.number().int().min(1200).max(2400),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  second: z.number().int().min(0).max(59).optional(),
  place: placeSchema,
});

export const optionsSchema = z.object({
  ayanamsa: z.enum(['lahiri', 'krishnamurti', 'raman', 'true_chitrapaksha']).optional(),
  nodeType: z.enum(['true', 'mean']).optional(),
}).optional();

export type Birth = z.infer<typeof birthSchema>;

/** A tiny in-process response cache (per warm instance). */
const cache = new Map<string, { value: string; expires: number }>();
function cacheGet(key: string): string | null {
  const e = cache.get(key);
  if (!e || Date.now() > e.expires) { cache.delete(key); return null; }
  return e.value;
}
function cacheSet(key: string, value: string, ttlSeconds: number): void {
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  cache.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
}

// ---------------------------------------------------------------------------
// geocoding
// ---------------------------------------------------------------------------

async function nominatim(q: string): Promise<{ name: string; latitude: number; longitude: number }[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`;
    const r = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'jothidam-app/1.0 (birth chart geocoding)' },
    });
    if (!r.ok) return [];
    const rows = (await r.json()) as { display_name: string; lat: string; lon: string }[];
    return rows
      .map((row) => ({ name: row.display_name, latitude: Number(row.lat), longitude: Number(row.lon) }))
      .filter((x) => Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function geocode(q: string): Promise<{ results: unknown[]; source: string }> {
  const query = q.trim();
  if (query.length < 2) return { results: [], source: 'bundled' };
  const local = searchCities(query).map((c) => ({
    name: [c.name, c.state, c.country].filter(Boolean).join(', ') + (c.ta ? ` (${c.ta})` : ''),
    latitude: c.latitude,
    longitude: c.longitude,
    timezone: resolveTimezone({ latitude: c.latitude, longitude: c.longitude }),
  }));
  if (local.length > 0) return { results: local, source: 'bundled' };
  const remote = (await nominatim(query)).map((r) => ({
    ...r, timezone: resolveTimezone({ latitude: r.latitude, longitude: r.longitude }),
  }));
  return { results: remote, source: 'nominatim' };
}

// ---------------------------------------------------------------------------
// horoscope (+ predictions, marriage, timeline, date-timeline)
// ---------------------------------------------------------------------------

export const horoscopeBody = z.object({
  birth: birthSchema,
  options: optionsSchema,
  referenceDate: z.string().datetime().optional(),
  sections: z.array(z.enum(['horoscope', 'predictions', 'marriage', 'timeline'])).optional(),
});

export function buildHoroscope(input: z.infer<typeof horoscopeBody>): string {
  const { birth, options, referenceDate, sections } = input;
  const wanted = new Set(sections ?? ['horoscope', 'predictions', 'marriage', 'timeline']);
  const ref = referenceDate ? new Date(referenceDate) : new Date();
  const refHour = new Date(Math.floor(ref.getTime() / 3600000) * 3600000);
  const key = `h:${JSON.stringify(birth)}:${JSON.stringify(options ?? {})}:${refHour.toISOString()}:${[...wanted].sort().join(',')}`;
  const hit = cacheGet(key);
  if (hit) return hit;

  const horoscope = computeFullHoroscope(birth, refHour, options ?? {});
  const payload: Record<string, unknown> = {};
  if (wanted.has('horoscope')) payload.horoscope = horoscope;
  if (wanted.has('predictions')) payload.predictions = predictAll(horoscope);
  if (wanted.has('marriage')) payload.marriage = marriageProfile(horoscope);
  if (wanted.has('timeline')) {
    payload.timeline = lifeTimeline(horoscope, 120);
    payload.dateTimeline = dateWiseTimeline(horoscope);
  }
  const body = JSON.stringify(payload);
  cacheSet(key, body, 3600);
  return body;
}

// ---------------------------------------------------------------------------
// forecast / porutham / panchangam / muhurtham / chat / reference
// ---------------------------------------------------------------------------

export const forecastBody = z.object({
  birth: birthSchema,
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  from: z.string().datetime().optional(),
  options: optionsSchema,
});

export function buildForecast(input: z.infer<typeof forecastBody>) {
  const from = input.from ? new Date(input.from) : new Date();
  const h = computeFullHoroscope(input.birth, from, input.options ?? {});
  return { forecast: periodicForecast(h, input.period, from) };
}

export const poruthamBody = z.object({
  bride: z.object({ nakshatra: z.number().int().min(0).max(26), pada: z.number().int().min(1).max(4).optional(), rasi: z.number().int().min(0).max(11).optional() }),
  groom: z.object({ nakshatra: z.number().int().min(0).max(26), pada: z.number().int().min(1).max(4).optional(), rasi: z.number().int().min(0).max(11).optional() }),
});

export function buildPorutham(input: z.infer<typeof poruthamBody>) {
  return { porutham: computePorutham(input.bride, input.groom) };
}

export const panchangamQuery = z.object({
  year: z.coerce.number().int(), month: z.coerce.number().int().min(1).max(12),
  day: z.coerce.number().int().min(1).max(31),
  lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180),
});

export function buildPanchangam(q: z.infer<typeof panchangamQuery>) {
  return { panchangam: panchangamFor({ year: q.year, month: q.month, day: q.day }, { latitude: q.lat, longitude: q.lon }) };
}

export const muhurthamQuery = z.object({
  year: z.coerce.number().int(), month: z.coerce.number().int().min(1).max(12),
  day: z.coerce.number().int().min(1).max(31),
  days: z.coerce.number().int().min(1).max(30).default(7),
  lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180),
  activity: z.enum(['marriage', 'business', 'travel', 'housewarming', 'naming', 'vehicle', 'general']).default('general'),
});

export function buildMuhurtham(q: z.infer<typeof muhurthamQuery>) {
  return {
    muhurtham: findMuhurthams(
      { year: q.year, month: q.month, day: q.day }, q.days,
      { latitude: q.lat, longitude: q.lon }, q.activity as MuhurthamActivity,
    ),
  };
}

export const chatBody = z.object({
  birth: birthSchema,
  question: z.string().min(2).max(500),
  options: optionsSchema,
});

export function buildChat(input: z.infer<typeof chatBody>) {
  const now = new Date();
  const h = computeFullHoroscope(input.birth, now, input.options ?? {});
  return { answer: answerQuestion(h, input.question, now) };
}

export function referenceData() {
  return {
    nakshatras: NAKSHATRAS.map((n) => ({ index: n.index, en: n.name.en, ta: n.name.ta, lord: n.lord })),
    rasis: RASIS.map((r) => ({ index: r.index, en: r.name.en, ta: r.name.ta, lord: r.lord })),
  };
}

// ---------------------------------------------------------------------------
// profiles (in-memory; see file header)
// ---------------------------------------------------------------------------

export interface ProfileRecord {
  id: string; name: string; gender?: string;
  year: number; month: number; day: number; hour: number; minute: number;
  placeName: string; latitude: number; longitude: number; timezone: string;
  nakshatra: number; rasi: number; lagna: number; favourite: boolean; createdAt: string;
}

const profiles = new Map<string, ProfileRecord>();
let seq = 0;

export const profileBody = z.object({
  name: z.string().min(1).max(120),
  gender: z.string().max(20).optional(),
  birth: birthSchema,
});

export function saveProfile(input: z.infer<typeof profileBody>): ProfileRecord {
  const { name, gender, birth } = input;
  const h = computeFullHoroscope(birth, new Date());
  const rec: ProfileRecord = {
    id: `mem_${++seq}`, name, gender,
    year: birth.year, month: birth.month, day: birth.day, hour: birth.hour, minute: birth.minute,
    placeName: birth.place.name ?? `${birth.place.latitude},${birth.place.longitude}`,
    latitude: birth.place.latitude, longitude: birth.place.longitude, timezone: h.time.timezone,
    nakshatra: h.birthDetails.janmaNakshatra.index, rasi: h.birthDetails.moonRasi.index,
    lagna: h.birthDetails.lagna.rasi, favourite: false, createdAt: new Date().toISOString(),
  };
  profiles.set(rec.id, rec);
  return rec;
}

export const profileQuery = z.object({
  name: z.string().optional(),
  nakshatra: z.coerce.number().int().min(0).max(26).optional(),
  rasi: z.coerce.number().int().min(0).max(11).optional(),
  place: z.string().optional(),
});

export function searchProfiles(q: z.infer<typeof profileQuery>): ProfileRecord[] {
  return [...profiles.values()].filter((r) =>
    (q.name === undefined || r.name.toLowerCase().includes(q.name.toLowerCase()))
    && (q.nakshatra === undefined || r.nakshatra === q.nakshatra)
    && (q.rasi === undefined || r.rasi === q.rasi)
    && (q.place === undefined || r.placeName.toLowerCase().includes(q.place.toLowerCase())),
  ).slice(0, 50);
}
