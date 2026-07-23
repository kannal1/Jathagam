/**
 * API routes. Every calculation endpoint validates input with zod, calls the
 * pure engines, and returns JSON (Dates serialise to ISO strings).
 */
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  computeFullHoroscope, computePorutham, findMuhurthams, panchangamFor,
  resolveTimezone, NAKSHATRAS, RASIS,
} from '@jothidam/astro-engine';
import type { MuhurthamActivity } from '@jothidam/astro-engine';
import {
  answerQuestion, dateWiseTimeline, lifeTimeline, marriageProfile, periodicForecast, predictAll,
} from '@jothidam/prediction-engine';
import { searchCities } from './data/cities.js';
import type { Cache } from './lib/cache.js';
import type { ProfileStore } from './lib/store.js';

const placeSchema = z.object({
  name: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().optional(),
  elevation: z.number().optional(),
});

const birthSchema = z.object({
  year: z.number().int().min(1200).max(2400),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  second: z.number().int().min(0).max(59).optional(),
  place: placeSchema,
});

const optionsSchema = z.object({
  ayanamsa: z.enum(['lahiri', 'krishnamurti', 'raman', 'true_chitrapaksha']).optional(),
  nodeType: z.enum(['true', 'mean']).optional(),
}).optional();

const horoscopeBody = z.object({
  birth: birthSchema,
  options: optionsSchema,
  referenceDate: z.string().datetime().optional(),
  sections: z.array(z.enum(['horoscope', 'predictions', 'marriage', 'timeline'])).optional(),
});

const poruthamBody = z.object({
  bride: z.object({ nakshatra: z.number().int().min(0).max(26), pada: z.number().int().min(1).max(4).optional(), rasi: z.number().int().min(0).max(11).optional() }),
  groom: z.object({ nakshatra: z.number().int().min(0).max(26), pada: z.number().int().min(1).max(4).optional(), rasi: z.number().int().min(0).max(11).optional() }),
});

const chatBody = z.object({
  birth: birthSchema,
  question: z.string().min(2).max(500),
  options: optionsSchema,
});

function bad(res: Response, err: z.ZodError): void {
  res.status(400).json({ error: 'invalid input', details: err.issues });
}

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
    return rows.map((row) => ({
      name: row.display_name,
      latitude: Number(row.lat),
      longitude: Number(row.lon),
    })).filter((x) => Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export function buildRouter(cache: Cache, store: ProfileStore): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, store: store.backend, time: new Date().toISOString() });
  });

  // ---- geocoding: bundled Tamil-aware city list first, OSM Nominatim fallback
  router.get('/geocode', async (req: Request, res: Response) => {
    const q = String(req.query.q ?? '').trim();
    if (q.length < 2) { res.json({ results: [] }); return; }
    const local = searchCities(q).map((c) => ({
      name: [c.name, c.state, c.country].filter(Boolean).join(', ') + (c.ta ? ` (${c.ta})` : ''),
      latitude: c.latitude,
      longitude: c.longitude,
      timezone: resolveTimezone({ latitude: c.latitude, longitude: c.longitude }),
    }));
    if (local.length > 0) { res.json({ results: local, source: 'bundled' }); return; }
    const remote = (await nominatim(q)).map((r) => ({
      ...r,
      timezone: resolveTimezone({ latitude: r.latitude, longitude: r.longitude }),
    }));
    res.json({ results: remote, source: 'nominatim' });
  });

  // ---- the big one: full horoscope + predictions
  router.post('/horoscope', async (req: Request, res: Response) => {
    const parsed = horoscopeBody.safeParse(req.body);
    if (!parsed.success) { bad(res, parsed.error); return; }
    const { birth, options, referenceDate, sections } = parsed.data;
    const wanted = new Set(sections ?? ['horoscope', 'predictions', 'marriage', 'timeline']);
    const ref = referenceDate ? new Date(referenceDate) : new Date();
    // Cache on birth+options (not the reference date's ms — round to the hour).
    const refHour = new Date(Math.floor(ref.getTime() / 3600000) * 3600000);
    const key = `h:${JSON.stringify(birth)}:${JSON.stringify(options ?? {})}:${refHour.toISOString()}:${[...wanted].sort().join(',')}`;
    const hit = await cache.get(key);
    if (hit) { res.type('application/json').send(hit); return; }

    try {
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
      await cache.set(key, body, 3600);
      res.type('application/json').send(body);
    } catch (err) {
      res.status(422).json({ error: (err as Error).message });
    }
  });

  // ---- periodic forecast (daily/weekly/monthly/yearly)
  router.post('/forecast', async (req: Request, res: Response) => {
    const schema = z.object({
      birth: birthSchema,
      period: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
      from: z.string().datetime().optional(),
      options: optionsSchema,
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) { bad(res, parsed.error); return; }
    const from = parsed.data.from ? new Date(parsed.data.from) : new Date();
    try {
      const h = computeFullHoroscope(parsed.data.birth, from, parsed.data.options ?? {});
      res.json({ forecast: periodicForecast(h, parsed.data.period, from) });
    } catch (err) {
      res.status(422).json({ error: (err as Error).message });
    }
  });

  // ---- porutham
  router.post('/porutham', (req: Request, res: Response) => {
    const parsed = poruthamBody.safeParse(req.body);
    if (!parsed.success) { bad(res, parsed.error); return; }
    res.json({ porutham: computePorutham(parsed.data.bride, parsed.data.groom) });
  });

  // ---- panchangam
  router.get('/panchangam', (req: Request, res: Response) => {
    const schema = z.object({
      year: z.coerce.number().int(), month: z.coerce.number().int().min(1).max(12),
      day: z.coerce.number().int().min(1).max(31),
      lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) { bad(res, parsed.error); return; }
    const { year, month, day, lat, lon } = parsed.data;
    try {
      res.json({ panchangam: panchangamFor({ year, month, day }, { latitude: lat, longitude: lon }) });
    } catch (err) {
      res.status(422).json({ error: (err as Error).message });
    }
  });

  // ---- muhurtham finder
  router.get('/muhurtham', (req: Request, res: Response) => {
    const schema = z.object({
      year: z.coerce.number().int(), month: z.coerce.number().int().min(1).max(12),
      day: z.coerce.number().int().min(1).max(31),
      days: z.coerce.number().int().min(1).max(30).default(7),
      lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180),
      activity: z.enum(['marriage', 'business', 'travel', 'housewarming', 'naming', 'vehicle', 'general']).default('general'),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) { bad(res, parsed.error); return; }
    const { year, month, day, days, lat, lon, activity } = parsed.data;
    try {
      res.json({
        muhurtham: findMuhurthams({ year, month, day }, days, { latitude: lat, longitude: lon }, activity as MuhurthamActivity),
      });
    } catch (err) {
      res.status(422).json({ error: (err as Error).message });
    }
  });

  // ---- chat with the horoscope
  router.post('/chat', (req: Request, res: Response) => {
    const parsed = chatBody.safeParse(req.body);
    if (!parsed.success) { bad(res, parsed.error); return; }
    try {
      const now = new Date();
      const h = computeFullHoroscope(parsed.data.birth, now, parsed.data.options ?? {});
      res.json({ answer: answerQuestion(h, parsed.data.question, now) });
    } catch (err) {
      res.status(422).json({ error: (err as Error).message });
    }
  });

  // ---- profiles: save / search / favourite (DB-backed with memory fallback)
  router.post('/profiles', async (req: Request, res: Response) => {
    const schema = z.object({
      name: z.string().min(1).max(120),
      gender: z.string().max(20).optional(),
      birth: birthSchema,
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) { bad(res, parsed.error); return; }
    const { name, gender, birth } = parsed.data;
    try {
      const h = computeFullHoroscope(birth, new Date());
      const rec = await store.save({
        name,
        gender,
        year: birth.year, month: birth.month, day: birth.day,
        hour: birth.hour, minute: birth.minute,
        placeName: birth.place.name ?? `${birth.place.latitude},${birth.place.longitude}`,
        latitude: birth.place.latitude, longitude: birth.place.longitude,
        timezone: h.time.timezone,
        nakshatra: h.birthDetails.janmaNakshatra.index,
        rasi: h.birthDetails.moonRasi.index,
        lagna: h.birthDetails.lagna.rasi,
        favourite: false,
      });
      res.status(201).json({ profile: rec });
    } catch (err) {
      res.status(422).json({ error: (err as Error).message });
    }
  });

  router.get('/profiles', async (req: Request, res: Response) => {
    const schema = z.object({
      name: z.string().optional(),
      year: z.coerce.number().int().optional(),
      month: z.coerce.number().int().optional(),
      day: z.coerce.number().int().optional(),
      nakshatra: z.coerce.number().int().min(0).max(26).optional(),
      rasi: z.coerce.number().int().min(0).max(11).optional(),
      place: z.string().optional(),
      favourite: z.coerce.boolean().optional(),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) { bad(res, parsed.error); return; }
    res.json({ profiles: await store.search(parsed.data), backend: store.backend });
  });

  router.patch('/profiles/:id/favourite', async (req: Request, res: Response) => {
    await store.setFavourite(String(req.params.id), Boolean(req.body?.favourite));
    res.json({ ok: true });
  });

  router.delete('/profiles/:id', async (req: Request, res: Response) => {
    await store.remove(String(req.params.id));
    res.json({ ok: true });
  });

  // ---- reference data for form dropdowns
  router.get('/reference', (_req, res) => {
    res.json({
      nakshatras: NAKSHATRAS.map((n) => ({ index: n.index, en: n.name.en, ta: n.name.ta, lord: n.lord })),
      rasis: RASIS.map((r) => ({ index: r.index, en: r.name.en, ta: r.name.ta, lord: r.lord })),
    });
  });

  return router;
}
