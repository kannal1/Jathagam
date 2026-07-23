/**
 * Vimshottari dasa system (BPHS): mahadasa -> bhukti -> antara -> pratyantara.
 *
 * Conventions
 * -----------
 * - 1 vimshottari year = 365.25 days EXACTLY (the convention used by standard
 *   Tamil panchangam software). 1 day = 86,400,000 ms, so
 *   1 year = 31,557,600,000 ms. All period boundaries are UTC instants at
 *   millisecond precision.
 * - The starting mahadasa is ruled by the lord of the Moon's janma nakshatra.
 *   Balance at birth = (1 - fraction of the nakshatra already traversed) x the
 *   lord's full years.
 * - The first mahadasa is stored CLIPPED to birth: `start` is the birth instant
 *   while `fullStart` preserves the notional beginning (before birth) of the
 *   whole period. Sub-period expansion always divides the FULL notional span
 *   in vimshottari proportion and only then clips children to the parent's
 *   clipped start — so the bhukti (and deeper) sequence running at birth begins
 *   mid-cycle, exactly as classical balance tables show.
 * - Containment convention: a period contains instant t iff start <= t < end.
 * - Pure and deterministic: no clocks are read; the caller passes all instants.
 */
import { PLANET_NAMES, VIMSHOTTARI } from '../core/constants.js';
import { NAKSHATRAS } from '../core/nakshatra-data.js';
import type {
  Explanation, GrahaId, LocalizedName, NakshatraPosition,
} from '../core/types.js';

/** Days in one vimshottari year (exact, by definition of this module). */
export const DASA_YEAR_DAYS = 365.25;
export const DASA_DAY_MS = 86_400_000;
/** 31,557,600,000 ms — one vimshottari year. */
export const DASA_YEAR_MS = DASA_YEAR_DAYS * DASA_DAY_MS;
/** One vimshottari month = year / 12 (used only for human-readable spans). */
export const DASA_MONTH_MS = DASA_YEAR_MS / 12;
export const VIMSHOTTARI_TOTAL_YEARS = 120;

export type DasaLevel = 'mahadasa' | 'bhukti' | 'antara' | 'pratyantara';

/** Levels from coarsest to finest; each level divides the one before it. */
export const DASA_LEVELS: readonly DasaLevel[] = [
  'mahadasa', 'bhukti', 'antara', 'pratyantara',
] as const;

export const DASA_LEVEL_NAMES: Record<DasaLevel, LocalizedName> = {
  mahadasa:    { en: 'Mahadasa',     ta: 'மகா திசை' },
  bhukti:      { en: 'Bhukti',       ta: 'புத்தி' },
  antara:      { en: 'Antara',       ta: 'அந்தரம்' },
  pratyantara: { en: 'Pratyantara',  ta: 'பிரத்தியந்தரம்' },
};

export interface DasaPeriod {
  lord: GrahaId;
  /** Tamil + English label of the ruling graha. */
  lordName: LocalizedName;
  level: DasaLevel;
  /** Actual start (clipped to the birth instant for the partial birth chain). */
  start: Date;
  end: Date;
  /** Actual duration in vimshottari years: (end - start) / 365.25d. */
  years: number;
  /**
   * Notional (unclipped) start of the period. Differs from `start` only for
   * the chain of periods that were already running at birth.
   */
  fullStart: Date;
  /** Notional duration in years: (end - fullStart) / 365.25d. */
  fullYears: number;
}

export interface DasaTree {
  birthUtc: Date;
  moonNakshatra: NakshatraPosition;
  nakshatraName: LocalizedName;
  /** Lord of the janma nakshatra = lord of the first mahadasa. */
  startingLord: GrahaId;
  startingLordName: LocalizedName;
  /** Years of the first mahadasa remaining at birth: (1 - fraction) x lord years. */
  balanceYears: number;
  /**
   * Mahadasas covering [birth, birth + 120y). The first is the partial balance
   * period; the last may extend beyond birth + 120y (it is never end-clipped).
   */
  mahadasas: DasaPeriod[];
  explanation: Explanation;
}

/** Human-readable remaining span using 365.25d years and year/12 months. */
export interface DasaRemaining {
  years: number;
  months: number;
  days: number;
  /** e.g. "3y 6m 0d" */
  formatted: string;
  totalMs: number;
}

export interface DasaChainLink {
  period: DasaPeriod;
  /**
   * Fraction elapsed of the FULL notional span, (t - fullStart)/(end - fullStart).
   * For the birth-clipped chain this matches the classical statement (e.g. a
   * 50%-traversed nakshatra means the mahadasa is 50% elapsed at birth).
   */
  elapsedFraction: number;
  remainingFraction: number;
  remaining: DasaRemaining;
}

export interface DasaChain {
  date: Date;
  mahadasa: DasaChainLink;
  bhukti: DasaChainLink;
  antara: DasaChainLink;
  pratyantara: DasaChainLink;
  explanation: Explanation;
}

export type DasaPeriodStatus = 'past' | 'current' | 'future';

export interface DasaTimelineEntry {
  period: DasaPeriod;
  /** Relative to the caller-supplied reference date (start <= ref < end = current). */
  status: DasaPeriodStatus;
}

export interface DasaTimeline {
  level: DasaLevel;
  from: Date;
  to: Date;
  referenceDate: Date;
  /** Chronologically ordered periods of `level` overlapping [from, to). */
  entries: DasaTimelineEntry[];
  explanation: Explanation;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function lordIndex(lord: GrahaId): number {
  const i = VIMSHOTTARI.findIndex((e) => e.lord === lord);
  if (i < 0) throw new RangeError(`'${lord}' is not a vimshottari dasa lord`);
  return i;
}

/** Full mahadasa duration (years) assigned to a lord in the 120-year cycle. */
export function vimshottariYearsOf(lord: GrahaId): number {
  return VIMSHOTTARI[lordIndex(lord)].years;
}

function childLevelOf(level: DasaLevel): DasaLevel | null {
  const i = DASA_LEVELS.indexOf(level);
  if (i < 0) throw new RangeError(`unknown dasa level '${level}'`);
  return i < DASA_LEVELS.length - 1 ? DASA_LEVELS[i + 1] : null;
}

function makePeriod(
  lord: GrahaId, level: DasaLevel, startMs: number, endMs: number, fullStartMs: number,
): DasaPeriod {
  return {
    lord,
    lordName: PLANET_NAMES[lord],
    level,
    start: new Date(startMs),
    end: new Date(endMs),
    years: (endMs - startMs) / DASA_YEAR_MS,
    fullStart: new Date(fullStartMs),
    fullYears: (endMs - fullStartMs) / DASA_YEAR_MS,
  };
}

function fmt(x: number): string {
  return String(parseFloat(x.toFixed(6)));
}

function remainingSpan(ms: number): DasaRemaining {
  const totalMs = Math.max(0, ms);
  const years = Math.floor(totalMs / DASA_YEAR_MS);
  let rem = totalMs - years * DASA_YEAR_MS;
  const months = Math.floor(rem / DASA_MONTH_MS);
  rem -= months * DASA_MONTH_MS;
  const days = Math.floor(rem / DASA_DAY_MS);
  return { years, months, days, formatted: `${years}y ${months}m ${days}d`, totalMs };
}

function findContaining(periods: DasaPeriod[], tMs: number): DasaPeriod | undefined {
  return periods.find((p) => p.start.getTime() <= tMs && tMs < p.end.getTime());
}

// ---------------------------------------------------------------------------
// 1. Mahadasa tree
// ---------------------------------------------------------------------------

/**
 * Build the Vimshottari mahadasa sequence covering [birth, birth + 120y).
 * The first entry is the partial balance period (start = birth, fullStart
 * before birth); subsequent lords follow the classical cycle, each full.
 */
export function vimshottariDasa(moonNakshatra: NakshatraPosition, birthUtc: Date): DasaTree {
  if (!Number.isInteger(moonNakshatra.index)
      || moonNakshatra.index < 0 || moonNakshatra.index > 26) {
    throw new RangeError(`nakshatra index must be an integer 0..26, got ${moonNakshatra.index}`);
  }
  if (!(moonNakshatra.fraction >= 0 && moonNakshatra.fraction < 1)) {
    throw new RangeError(`nakshatra fraction must be in [0,1), got ${moonNakshatra.fraction}`);
  }
  if (!Number.isFinite(birthUtc.getTime())) {
    throw new RangeError('birthUtc is an invalid Date');
  }

  const nak = NAKSHATRAS[moonNakshatra.index];
  const startingLord = nak.lord; // canonical; equals moonNakshatra.lord by construction
  const lordYears = vimshottariYearsOf(startingLord);
  const balanceYears = (1 - moonNakshatra.fraction) * lordYears;

  const birthMs = birthUtc.getTime();
  const firstFullStartMs = Math.round(birthMs - moonNakshatra.fraction * lordYears * DASA_YEAR_MS);
  const horizonMs = birthMs + VIMSHOTTARI_TOTAL_YEARS * DASA_YEAR_MS;
  const startIdx = lordIndex(startingLord);

  const mahadasas: DasaPeriod[] = [];
  let cumYears = 0;
  let prevBoundaryMs = firstFullStartMs;
  for (let k = 0; prevBoundaryMs < horizonMs; k++) {
    const entry = VIMSHOTTARI[(startIdx + k) % VIMSHOTTARI.length];
    cumYears += entry.years; // integer arithmetic: boundaries never drift
    const boundaryMs = Math.round(firstFullStartMs + cumYears * DASA_YEAR_MS);
    mahadasas.push(makePeriod(
      entry.lord, 'mahadasa', Math.max(prevBoundaryMs, birthMs), boundaryMs, prevBoundaryMs,
    ));
    prevBoundaryMs = boundaryMs;
  }

  const explanation: Explanation = {
    method: `Vimshottari dasa (BPHS): the starting mahadasa is ruled by the lord of the `
      + `Moon's janma nakshatra (${nak.name.en}, lord ${PLANET_NAMES[startingLord].en}). `
      + `Balance at birth = (1 - fraction traversed) x lord's years = `
      + `(1 - ${fmt(moonNakshatra.fraction)}) x ${lordYears}y = ${fmt(balanceYears)}y. `
      + `One dasa year = 365.25 days exactly; the nine lords total 120 years.`,
    meaning: 'Mahadasas set the governing planetary influence over long chapters of life; '
      + 'the sequence and sub-divisions time when each graha delivers its promise in the chart.',
    factors: [
      `Janma nakshatra: ${nak.name.en} (${nak.name.ta})`,
      `Nakshatra lord: ${PLANET_NAMES[startingLord].en} (${PLANET_NAMES[startingLord].ta})`,
      `Fraction traversed at birth: ${fmt(moonNakshatra.fraction)}`,
      `Balance at birth: ${fmt(balanceYears)} of ${lordYears} years`,
      'Year convention: 365.25 days exactly',
    ],
    confidence: 1,
  };

  return {
    birthUtc,
    moonNakshatra,
    nakshatraName: nak.name,
    startingLord,
    startingLordName: PLANET_NAMES[startingLord],
    balanceYears,
    mahadasas,
    explanation,
  };
}

// ---------------------------------------------------------------------------
// 2. Lazy sub-period expansion
// ---------------------------------------------------------------------------

/**
 * Children of a period at the next level, in vimshottari proportion of the
 * parent's FULL notional span (child full duration = parent full duration x
 * child lord years / 120), starting from the parent's own lord and cycling.
 * Children are then clipped to the parent's actual start: children wholly
 * before it are dropped, the straddling child keeps its notional `fullStart`
 * but starts at the parent's start. Children exactly tile [start, end].
 * Returns [] for a pratyantara (finest level).
 */
export function subPeriods(period: DasaPeriod): DasaPeriod[] {
  const childLevel = childLevelOf(period.level);
  if (childLevel === null) return [];

  const fullStartMs = period.fullStart.getTime();
  const endMs = period.end.getTime();
  const fullSpanMs = endMs - fullStartMs;
  const clipMs = period.start.getTime();
  const startIdx = lordIndex(period.lord);

  const out: DasaPeriod[] = [];
  let cumYears = 0;
  let prevBoundaryMs = fullStartMs;
  for (let k = 0; k < VIMSHOTTARI.length; k++) {
    const entry = VIMSHOTTARI[(startIdx + k) % VIMSHOTTARI.length];
    cumYears += entry.years;
    // Last child ends exactly at the parent's end — guarantees exact tiling.
    const boundaryMs = k === VIMSHOTTARI.length - 1
      ? endMs
      : Math.round(fullStartMs + (cumYears / VIMSHOTTARI_TOTAL_YEARS) * fullSpanMs);
    const childFullStartMs = prevBoundaryMs;
    prevBoundaryMs = boundaryMs;
    if (boundaryMs <= clipMs) continue; // wholly before the parent's clipped start
    out.push(makePeriod(
      entry.lord, childLevel, Math.max(childFullStartMs, clipMs), boundaryMs, childFullStartMs,
    ));
  }
  return out;
}

function assertLevel(period: DasaPeriod, expected: DasaLevel): void {
  if (period.level !== expected) {
    throw new TypeError(`expected a ${expected} period, got '${period.level}'`);
  }
}

/** Bhuktis (antardasas) of a mahadasa. */
export function bhuktisOf(mahadasa: DasaPeriod): DasaPeriod[] {
  assertLevel(mahadasa, 'mahadasa');
  return subPeriods(mahadasa);
}

/** Antaras of a bhukti. */
export function antarasOf(bhukti: DasaPeriod): DasaPeriod[] {
  assertLevel(bhukti, 'bhukti');
  return subPeriods(bhukti);
}

/** Pratyantaras of an antara. */
export function pratyantarasOf(antara: DasaPeriod): DasaPeriod[] {
  assertLevel(antara, 'antara');
  return subPeriods(antara);
}

// ---------------------------------------------------------------------------
// 3. Active chain at a date
// ---------------------------------------------------------------------------

function chainLink(period: DasaPeriod, tMs: number): DasaChainLink {
  const fullStartMs = period.fullStart.getTime();
  const endMs = period.end.getTime();
  const span = endMs - fullStartMs;
  const elapsedFraction = span > 0 ? (tMs - fullStartMs) / span : 1;
  return {
    period,
    elapsedFraction,
    remainingFraction: 1 - elapsedFraction,
    remaining: remainingSpan(endMs - tMs),
  };
}

function mustFind(periods: DasaPeriod[], tMs: number, level: DasaLevel): DasaPeriod {
  const p = findContaining(periods, tMs);
  if (!p) throw new Error(`internal: no ${level} contains t=${tMs} despite parent containment`);
  return p;
}

/**
 * The mahadasa/bhukti/antara/pratyantara active at `date` (start <= date < end),
 * with elapsed/remaining fractions and a human-readable remaining span.
 * Throws RangeError when `date` falls outside [birth, end of computed span).
 */
export function dasaChainAt(tree: DasaTree, date: Date): DasaChain {
  const tMs = date.getTime();
  const maha = findContaining(tree.mahadasas, tMs);
  if (!maha) {
    throw new RangeError(
      `${date.toISOString()} is outside the computed dasa span `
      + `[${tree.birthUtc.toISOString()}, +120y)`,
    );
  }
  const bhukti = mustFind(subPeriods(maha), tMs, 'bhukti');
  const antara = mustFind(subPeriods(bhukti), tMs, 'antara');
  const pratyantara = mustFind(subPeriods(antara), tMs, 'pratyantara');

  const explanation: Explanation = {
    method: 'Walked the vimshottari hierarchy down four levels using containment '
      + '(start <= t < end). Each level divides its parent\'s full notional span in '
      + 'vimshottari proportion (lord years / 120), starting from the parent\'s own lord; '
      + 'elapsed fractions are measured against the full notional span.',
    meaning: 'The running lords, from mahadasa down to pratyantara, jointly colour the '
      + 'events of this date; the finer the level, the shorter and more specific the influence.',
    factors: [
      `Mahadasa: ${maha.lordName.en} (${maha.lordName.ta})`,
      `Bhukti: ${bhukti.lordName.en} (${bhukti.lordName.ta})`,
      `Antara: ${antara.lordName.en} (${antara.lordName.ta})`,
      `Pratyantara: ${pratyantara.lordName.en} (${pratyantara.lordName.ta})`,
    ],
    confidence: 1,
  };

  return {
    date,
    mahadasa: chainLink(maha, tMs),
    bhukti: chainLink(bhukti, tMs),
    antara: chainLink(antara, tMs),
    pratyantara: chainLink(pratyantara, tMs),
    explanation,
  };
}

// ---------------------------------------------------------------------------
// 4. Flat timeline for UI
// ---------------------------------------------------------------------------

/**
 * Flat, chronologically ordered list of all periods of `level` overlapping
 * [fromDate, toDate), each classified past/current/future relative to
 * `referenceDate` (deterministic: the caller supplies the reference instant).
 */
export function dasaTimeline(
  tree: DasaTree,
  fromDate: Date,
  toDate: Date,
  level: DasaLevel,
  referenceDate: Date,
): DasaTimeline {
  const fromMs = fromDate.getTime();
  const toMs = toDate.getTime();
  if (!(fromMs < toMs)) throw new RangeError('fromDate must be strictly before toDate');
  const depth = DASA_LEVELS.indexOf(level);
  if (depth < 0) throw new RangeError(`unknown dasa level '${level}'`);

  const overlaps = (p: DasaPeriod) => p.end.getTime() > fromMs && p.start.getTime() < toMs;

  let current: DasaPeriod[] = tree.mahadasas.filter(overlaps);
  for (let d = 1; d <= depth; d++) {
    current = current.flatMap((p) => subPeriods(p)).filter(overlaps);
  }

  const refMs = referenceDate.getTime();
  const entries: DasaTimelineEntry[] = current.map((period) => {
    const s = period.start.getTime();
    const e = period.end.getTime();
    const status: DasaPeriodStatus = e <= refMs ? 'past' : s <= refMs ? 'current' : 'future';
    return { period, status };
  });

  const explanation: Explanation = {
    method: `Expanded the vimshottari tree lazily to the '${level}' level `
      + `(${DASA_LEVEL_NAMES[level].en} / ${DASA_LEVEL_NAMES[level].ta}) and kept periods `
      + `overlapping [${fromDate.toISOString()}, ${toDate.toISOString()}); status is `
      + 'relative to the supplied reference date (contains it = current).',
    meaning: 'A chronological band of dasa periods for timeline display: '
      + 'what ruled the past, what rules now, and what comes next.',
    factors: [
      `Level: ${DASA_LEVEL_NAMES[level].en}`,
      `Window: ${fromDate.toISOString()} .. ${toDate.toISOString()}`,
      `Reference date: ${referenceDate.toISOString()}`,
      `Periods found: ${entries.length}`,
    ],
    confidence: 1,
  };

  return { level, from: fromDate, to: toDate, referenceDate, entries, explanation };
}
