/**
 * Jothidam API server. Express + zod-validated routes over the pure
 * calculation & prediction engines, with Redis (or in-memory) response cache
 * and Prisma/PostgreSQL (or in-memory) profile storage.
 */
import express from 'express';
import cors from 'cors';
import { buildRouter } from './routes.js';
import { createCache } from './lib/cache.js';
import { createStore } from './lib/store.js';

const PORT = Number(process.env.PORT ?? 4000);

async function main(): Promise<void> {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  // lightweight request log
  app.use((req, _res, next) => {
    const started = Date.now();
    _res.on('finish', () => {
      // eslint-disable-next-line no-console
      console.log(`${req.method} ${req.originalUrl} -> ${_res.statusCode} (${Date.now() - started}ms)`);
    });
    next();
  });

  const { cache, backend } = await createCache();
  const store = await createStore();
  console.log(`[api] cache backend: ${backend}`);

  app.use('/api', buildRouter(cache, store));

  app.get('/', (_req, res) => {
    res.json({
      name: 'Jothidam API',
      version: '1.0.0',
      docs: '/api/openapi.json',
      endpoints: [
        'GET  /api/health',
        'GET  /api/geocode?q=',
        'POST /api/horoscope',
        'POST /api/forecast',
        'POST /api/porutham',
        'GET  /api/panchangam?year&month&day&lat&lon',
        'GET  /api/muhurtham?year&month&day&days&lat&lon&activity',
        'POST /api/chat',
        'POST /api/profiles',
        'GET  /api/profiles?name&nakshatra&rasi&place',
        'GET  /api/reference',
      ],
    });
  });

  app.use((_req, res) => res.status(404).json({ error: 'not found' }));

  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[api] Jothidam API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[api] fatal', err);
  process.exit(1);
});
