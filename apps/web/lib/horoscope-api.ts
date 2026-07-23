/**
 * Horoscope API client. Types are imported directly from the engines
 * (transpiled by Next) so the client can never drift from the server payload.
 */
import type { FullHoroscope } from '@jothidam/astro-engine';
import type { DateTimelineEntry, Prediction, YearForecast } from '@jothidam/prediction-engine';
import { API_BASE_URL } from './api';

export interface MarriageProfile {
  prediction: Prediction;
  ageBand: { from: number; to: number; basis: string } | null;
  loveLeaning: boolean;
  divorceRisk: 'low' | 'moderate' | 'elevated';
  secondMarriageIndicated: boolean;
}

export interface HoroscopeResponse {
  horoscope: FullHoroscope;
  predictions: Prediction[];
  marriage: MarriageProfile;
  timeline: YearForecast[];
  /** Exact-date bhukti periods (with antara slices) — the date-wise timeline. */
  dateTimeline: DateTimelineEntry[];
}

export interface BirthPayload {
  year: number; month: number; day: number; hour: number; minute: number;
  place: { name?: string; latitude: number; longitude: number };
}

export async function fetchHoroscope(
  birth: BirthPayload,
  signal?: AbortSignal,
): Promise<HoroscopeResponse> {
  const res = await fetch(`${API_BASE_URL}/api/horoscope`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ birth }),
    signal,
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error((detail as { error?: string }).error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<HoroscopeResponse>;
}
