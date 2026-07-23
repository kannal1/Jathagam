/**
 * Profile storage: Prisma/PostgreSQL when DATABASE_URL is configured,
 * otherwise an in-memory store (clearly logged) so the app always boots.
 * The storage interface is search-oriented: name / DOB / nakshatra / rasi /
 * place, as required by the search feature.
 */
export interface ProfileRecord {
  id: string;
  name: string;
  gender?: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  placeName: string;
  latitude: number;
  longitude: number;
  timezone: string;
  nakshatra: number;
  rasi: number;
  lagna: number;
  favourite: boolean;
  createdAt: string;
}

export interface ProfileQuery {
  name?: string;
  year?: number;
  month?: number;
  day?: number;
  nakshatra?: number;
  rasi?: number;
  place?: string;
  favourite?: boolean;
}

export interface ProfileStore {
  backend: 'prisma' | 'memory';
  save(p: Omit<ProfileRecord, 'id' | 'createdAt'>): Promise<ProfileRecord>;
  search(q: ProfileQuery): Promise<ProfileRecord[]>;
  get(id: string): Promise<ProfileRecord | null>;
  setFavourite(id: string, favourite: boolean): Promise<void>;
  remove(id: string): Promise<void>;
}

class MemoryStore implements ProfileStore {
  backend = 'memory' as const;
  private rows = new Map<string, ProfileRecord>();
  private seq = 0;

  async save(p: Omit<ProfileRecord, 'id' | 'createdAt'>): Promise<ProfileRecord> {
    const rec: ProfileRecord = { ...p, id: `mem_${++this.seq}`, createdAt: new Date().toISOString() };
    this.rows.set(rec.id, rec);
    return rec;
  }

  async search(q: ProfileQuery): Promise<ProfileRecord[]> {
    return [...this.rows.values()].filter((r) =>
      (q.name === undefined || r.name.toLowerCase().includes(q.name.toLowerCase()))
      && (q.year === undefined || r.year === q.year)
      && (q.month === undefined || r.month === q.month)
      && (q.day === undefined || r.day === q.day)
      && (q.nakshatra === undefined || r.nakshatra === q.nakshatra)
      && (q.rasi === undefined || r.rasi === q.rasi)
      && (q.place === undefined || r.placeName.toLowerCase().includes(q.place.toLowerCase()))
      && (q.favourite === undefined || r.favourite === q.favourite),
    ).slice(0, 50);
  }

  async get(id: string): Promise<ProfileRecord | null> {
    return this.rows.get(id) ?? null;
  }

  async setFavourite(id: string, favourite: boolean): Promise<void> {
    const r = this.rows.get(id);
    if (r) r.favourite = favourite;
  }

  async remove(id: string): Promise<void> {
    this.rows.delete(id);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
class PrismaStore implements ProfileStore {
  backend = 'prisma' as const;
  constructor(private prisma: any) {}

  async save(p: Omit<ProfileRecord, 'id' | 'createdAt'>): Promise<ProfileRecord> {
    const row = await this.prisma.profile.create({ data: p });
    return { ...row, createdAt: row.createdAt.toISOString() };
  }

  async search(q: ProfileQuery): Promise<ProfileRecord[]> {
    const rows = await this.prisma.profile.findMany({
      where: {
        ...(q.name ? { name: { contains: q.name, mode: 'insensitive' } } : {}),
        ...(q.year !== undefined ? { year: q.year } : {}),
        ...(q.month !== undefined ? { month: q.month } : {}),
        ...(q.day !== undefined ? { day: q.day } : {}),
        ...(q.nakshatra !== undefined ? { nakshatra: q.nakshatra } : {}),
        ...(q.rasi !== undefined ? { rasi: q.rasi } : {}),
        ...(q.place ? { placeName: { contains: q.place, mode: 'insensitive' } } : {}),
        ...(q.favourite !== undefined ? { favourite: q.favourite } : {}),
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r: any) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  }

  async get(id: string): Promise<ProfileRecord | null> {
    const r = await this.prisma.profile.findUnique({ where: { id } });
    return r ? { ...r, createdAt: r.createdAt.toISOString() } : null;
  }

  async setFavourite(id: string, favourite: boolean): Promise<void> {
    await this.prisma.profile.update({ where: { id }, data: { favourite } });
  }

  async remove(id: string): Promise<void> {
    await this.prisma.profile.delete({ where: { id } });
  }
}

export async function createStore(): Promise<ProfileStore> {
  if (process.env.DATABASE_URL) {
    try {
      const mod: any = await import('@prisma/client');
      const prisma = new mod.PrismaClient();
      await prisma.$queryRaw`SELECT 1`;
      console.log('[store] PostgreSQL connected via Prisma');
      return new PrismaStore(prisma);
    } catch (err) {
      console.warn(`[store] DATABASE_URL set but Prisma unavailable (${(err as Error).message}); using in-memory store`);
    }
  } else {
    console.warn('[store] DATABASE_URL not set — using in-memory store (profiles are not persisted)');
  }
  return new MemoryStore();
}
