/**
 * Thin, validated client for the Jothidam API.
 * All responses are shape-checked at this boundary before use.
 */

/**
 * API base URL. Defaults to '' (same-origin) so the app talks to its own
 * Next.js Route Handlers under /api — this is what makes a single-app Vercel
 * deployment work. Set NEXT_PUBLIC_API_URL only to point at a separate backend.
 */
export const API_BASE_URL: string = process.env.NEXT_PUBLIC_API_URL ?? '';

export interface GeocodeResult {
  name: string;
  /** Degrees, north positive. */
  latitude: number;
  /** Degrees, east positive. */
  longitude: number;
  /** IANA timezone, e.g. "Asia/Kolkata". */
  timezone?: string;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Validate one raw geocode entry; returns null when malformed. */
function parseGeocodeEntry(raw: unknown): GeocodeResult | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const entry = raw as Record<string, unknown>;
  if (typeof entry.name !== 'string' || entry.name.trim() === '') return null;
  if (!isFiniteNumber(entry.latitude) || !isFiniteNumber(entry.longitude)) return null;
  if (entry.latitude < -90 || entry.latitude > 90) return null;
  if (entry.longitude < -180 || entry.longitude > 180) return null;
  const result: GeocodeResult = {
    name: entry.name,
    latitude: entry.latitude,
    longitude: entry.longitude,
  };
  if (typeof entry.timezone === 'string' && entry.timezone !== '') {
    result.timezone = entry.timezone;
  }
  return result;
}

/**
 * Search places by free-text query.
 * The API returns `{ results: [{ name, latitude, longitude, timezone? }] }`.
 * Malformed entries are silently dropped; a non-OK response throws.
 */
export async function geocode(
  query: string,
  signal?: AbortSignal,
): Promise<GeocodeResult[]> {
  const url = `${API_BASE_URL}/api/geocode?q=${encodeURIComponent(query)}`;
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Geocode request failed with status ${response.status}`);
  }
  const payload: unknown = await response.json();
  const results =
    typeof payload === 'object' && payload !== null && Array.isArray((payload as { results?: unknown }).results)
      ? ((payload as { results: unknown[] }).results)
      : [];
  return results
    .map(parseGeocodeEntry)
    .filter((entry): entry is GeocodeResult => entry !== null);
}
