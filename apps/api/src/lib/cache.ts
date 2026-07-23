/**
 * Response cache: Redis when REDIS_URL is configured, otherwise an in-process
 * LRU. Horoscope computation is deterministic, so cache keys are the
 * serialized inputs.
 */
type Entry = { value: string; expires: number };

const MAX_ENTRIES = 500;

class MemoryCache {
  private map = new Map<string, Entry>();

  async get(key: string): Promise<string | null> {
    const e = this.map.get(key);
    if (!e) return null;
    if (Date.now() > e.expires) {
      this.map.delete(key);
      return null;
    }
    // refresh LRU position
    this.map.delete(key);
    this.map.set(key, e);
    return e.value;
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (this.map.size >= MAX_ENTRIES) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
    this.map.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
  }
}

export interface Cache {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
}

export async function createCache(): Promise<{ cache: Cache; backend: 'redis' | 'memory' }> {
  const url = process.env.REDIS_URL;
  if (url) {
    try {
      const { default: Redis } = await import('ioredis');
      const redis = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1 });
      await redis.connect();
      return {
        backend: 'redis',
        cache: {
          get: (k) => redis.get(k),
          set: async (k, v, ttl) => { await redis.set(k, v, 'EX', ttl); },
        },
      };
    } catch (err) {
      console.warn(`[cache] REDIS_URL set but unreachable (${(err as Error).message}); using memory cache`);
    }
  }
  return { backend: 'memory', cache: new MemoryCache() };
}
