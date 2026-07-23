/**
 * Prediction engine types. Every prediction is a scored, explained inference
 * from computed chart factors — never template text detached from the chart.
 */
import type { Explanation, GrahaId, LocalizedName } from '@jothidam/astro-engine';

export type Domain =
  | 'career' | 'marriage' | 'health' | 'education' | 'wealth'
  | 'children' | 'foreign' | 'general';

export const DOMAIN_NAMES: Record<Domain, LocalizedName> = {
  career:    { en: 'Career',        ta: 'தொழில்' },
  marriage:  { en: 'Marriage',      ta: 'திருமணம்' },
  health:    { en: 'Health',        ta: 'உடல்நலம்' },
  education: { en: 'Education',     ta: 'கல்வி' },
  wealth:    { en: 'Wealth',        ta: 'செல்வம்' },
  children:  { en: 'Children',      ta: 'குழந்தைகள்' },
  foreign:   { en: 'Foreign',       ta: 'வெளிநாடு' },
  general:   { en: 'General',       ta: 'பொது' },
};

export type Polarity = 'favourable' | 'mixed' | 'challenging';

export interface Factor {
  /** Human-readable statement of the chart factor. */
  text: string;
  /** Signed contribution to the domain score (-1..+1 per factor). */
  weight: number;
  /** Where it came from: house/lord/karaka/yoga/dosha/varga/dasa. */
  source: string;
}

export interface TimingWindow {
  startIso: string;
  endIso: string;
  label: string;
  basis: string;
  score: number;
}

export interface Prediction {
  domain: Domain;
  domainName: LocalizedName;
  headline: LocalizedName;
  polarity: Polarity;
  /** 0..1 — normalised domain score presented as a tendency probability. */
  probability: number;
  /** 0..100 raw domain score. */
  score: number;
  factors: Factor[];
  timing: TimingWindow[];
  detail: string;
  explanation: Explanation;
}

export type YearEventKind =
  | 'marriage' | 'career' | 'finance' | 'children' | 'education' | 'health'
  | 'property' | 'foreign' | 'family' | 'spiritual' | 'caution' | 'transit' | 'period';

/** One concrete, cited statement about what a year brings. */
export interface YearEvent {
  kind: YearEventKind;
  text: LocalizedName;
  /** Which computed fact produced this statement. */
  basis: string;
  /** 0..1 — how strongly the configuration supports it. */
  emphasis: number;
  /** For 'period' events (antara sub-periods / dasa changes): exact dates. */
  fromIso?: string;
  toIso?: string;
}

export interface YearForecast {
  age: number;
  year: number;
  startIso: string;
  mahadasa: GrahaId;
  bhukti: GrahaId;
  /** 0..100 overall tone of the year. */
  tone: number;
  polarity: Polarity;
  domains: Partial<Record<Domain, { note: string; score: number }>>;
  highlights: string[];
  cautions: string[];
  /** Concrete happenings: house activations, event flags, antara schedule, transits. */
  events: YearEvent[];
}

/** One antara sub-period with exact dates and role flags. */
export interface AntaraSlice {
  lord: GrahaId;
  lordName: LocalizedName;
  startIso: string;
  endIso: string;
  tone: number;
  maraka: boolean;
  badhaka: boolean;
  /** The lord's role is neutralised (neecha or in 6/8/12) -> gives good results. */
  neutralized: boolean;
}

/** One bhukti period of the date-wise timeline (exact dates, not year buckets). */
export interface DateTimelineEntry {
  mahadasa: GrahaId;
  mahadasaName: LocalizedName;
  bhukti: GrahaId;
  bhuktiName: LocalizedName;
  startIso: string;
  endIso: string;
  ageAtStart: number;
  ageAtEnd: number;
  tone: number;
  polarity: Polarity;
  /** Bhukti lord's special roles under the quality-based school. */
  marakaLord: boolean;
  badhakaLord: boolean;
  /** Role neutralised (நிவர்த்தி: neecha or hidden in 6/8/12) -> good results. */
  roleNeutralized: boolean;
  headline: LocalizedName;
  notes: { text: LocalizedName; basis: string }[];
  antaras: AntaraSlice[];
  /**
   * The tone's exact arithmetic in tone points (sums to `tone`):
   * one line for the mahadasa lord's 45% share, then the bhukti lord's
   * school-rule components each scaled by 55%.
   */
  calc: { label: LocalizedName; points: number }[];
}

export interface PeriodicForecast {
  period: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startIso: string;
  endIso: string;
  tone: number;
  polarity: Polarity;
  summary: string;
  domains: Partial<Record<Domain, { note: string; score: number }>>;
  factors: Factor[];
  explanation: Explanation;
}
