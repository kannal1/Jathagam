/**
 * Muhurtham (electional) finder: scans days, scores candidate windows from the
 * real panchangam. Every score contribution cites the panchangam element that
 * produced it — no fixed "good time" lists, everything derives from the
 * computed tithi / nakshatra / yoga / karana / gowri / weekday of that day.
 */
import { NAKSHATRAS } from '../../core/nakshatra-data.js';
import type { Explanation, GeoPlace, LocalizedName } from '../../core/types.js';
import { Panchangam, panchangamFor, TimeWindow } from './panchangam.js';

export type MuhurthamActivity =
  | 'marriage' | 'business' | 'travel' | 'housewarming' | 'naming' | 'vehicle' | 'general';

export const ACTIVITY_NAMES: Record<MuhurthamActivity, LocalizedName> = {
  marriage:     { en: 'Marriage',        ta: 'திருமணம்' },
  business:     { en: 'New business',    ta: 'புதிய தொழில்' },
  travel:       { en: 'Travel',          ta: 'பயணம்' },
  housewarming: { en: 'House warming',   ta: 'கிரகப்பிரவேசம்' },
  naming:       { en: 'Naming ceremony', ta: 'பெயர் சூட்டு விழா' },
  vehicle:      { en: 'Vehicle purchase', ta: 'வாகனம் வாங்குதல்' },
  general:      { en: 'General auspicious work', ta: 'பொது சுப காரியம்' },
};

/** Classical muhurtha nakshatras per activity (0-based indices, Ashwini=0). */
export const ACTIVITY_NAKSHATRAS: Record<MuhurthamActivity, number[]> = {
  marriage:     [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26],
  business:     [0, 3, 7, 11, 12, 13, 14, 16, 20, 21, 26],
  travel:       [0, 4, 6, 7, 12, 16, 21, 22, 26],
  housewarming: [3, 4, 11, 12, 13, 14, 16, 20, 21, 23, 25, 26],
  naming:       [0, 3, 4, 6, 7, 12, 14, 16, 21, 23, 26],
  vehicle:      [0, 3, 4, 7, 12, 13, 14, 16, 21, 22, 26],
  general:      [0, 3, 4, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26],
};

/** Weekdays (0=Sun) favoured / avoided per activity. */
const ACTIVITY_WEEKDAYS: Record<MuhurthamActivity, { good: number[]; bad: number[] }> = {
  marriage:     { good: [1, 3, 4, 5], bad: [2, 6] },
  business:     { good: [3, 4, 5], bad: [2, 6] },
  travel:       { good: [1, 3, 4, 5], bad: [2, 6] },
  housewarming: { good: [1, 3, 4, 5], bad: [2, 0] },
  naming:       { good: [1, 3, 4, 5], bad: [2, 6] },
  vehicle:      { good: [1, 3, 4, 5], bad: [2, 0] },
  general:      { good: [1, 3, 4, 5], bad: [2] },
};

/** Rikta tithis (4,9,14 in each paksha) and amavasai are avoided. */
function tithiPenalty(index: number): { points: number; reason?: string } {
  const within = index > 15 ? index - 15 : index;
  if (index === 30) return { points: -4, reason: 'Amavasai (new moon) — avoided for beginnings' };
  if (within === 4 || within === 9 || within === 14) {
    return { points: -3, reason: `Rikta tithi (${within}) — inauspicious for new undertakings` };
  }
  if (within === 2 || within === 3 || within === 5 || within === 7 || within === 10 || within === 11 || within === 13 || index === 15) {
    return { points: 2, reason: 'auspicious tithi' };
  }
  return { points: 0 };
}

export interface MuhurthamWindow extends TimeWindow {
  date: string;
  score: number;
  reasons: string[];
  cautions: string[];
  gowriName: LocalizedName;
  panchangamSummary: {
    tithi: string;
    nakshatra: string;
    yoga: string;
    weekday: string;
  };
}

export interface MuhurthamReport {
  activity: MuhurthamActivity;
  activityName: LocalizedName;
  windows: MuhurthamWindow[];
  explanation: Explanation;
}

function overlaps(a: TimeWindow, b: TimeWindow): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * Scan `days` days from a start date and return ranked auspicious windows.
 * Candidate windows are the good Gowri segments of each day, filtered against
 * Rahu Kalam / Yamagandam / Kuligai, then scored by the day's panchangam.
 */
export function findMuhurthams(
  start: { year: number; month: number; day: number },
  days: number,
  place: GeoPlace,
  activity: MuhurthamActivity = 'general',
  limit = 12,
): MuhurthamReport {
  const windows: MuhurthamWindow[] = [];
  const startUtcDay = Date.UTC(start.year, start.month - 1, start.day);

  for (let d = 0; d < days; d++) {
    const dt = new Date(startUtcDay + d * 86_400_000);
    const p = panchangamFor(
      { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() },
      place,
    );
    if (!p.sunrise || !p.sunset) continue;
    windows.push(...scoreDay(p, activity));
  }
  windows.sort((a, b) => b.score - a.score || a.start.getTime() - b.start.getTime());

  const explanation: Explanation = {
    method: 'For each day the full panchangam is computed from real Sun/Moon positions. '
      + 'Candidate windows = auspicious Gowri segments not intersecting Rahu Kalam, '
      + 'Yamagandam or Kuligai. Scores: +3 activity-favourable moon nakshatra, '
      + '+/-tithi class (rikta/amavasai penalised), +/-weekday for the activity, '
      + '-2 inauspicious nithya yoga, -2 Vishti karana, +1 Abhijit overlap, +1 strong Gowri '
      + '(Amirdha/Dhanam).',
    meaning: `Ranked auspicious start times for ${ACTIVITY_NAMES[activity].en}.`,
    factors: ['tithi', 'moon nakshatra', 'nithya yoga', 'karana', 'gowri', 'weekday', 'rahu kalam avoidance'],
    confidence: 0.8,
  };
  return {
    activity,
    activityName: ACTIVITY_NAMES[activity],
    windows: windows.slice(0, limit),
    explanation,
  };
}

function scoreDay(p: Panchangam, activity: MuhurthamActivity): MuhurthamWindow[] {
  const out: MuhurthamWindow[] = [];
  const bad = [p.rahuKalam, p.yamagandam, p.kuligai];

  for (const g of p.gowri) {
    if (!g.good) continue;
    if (bad.some((b) => overlaps(g, b))) continue;

    let score = 0;
    const reasons: string[] = [];
    const cautions: string[] = [];

    reasons.push(`Gowri ${g.name.en} (${g.name.ta}) — auspicious segment`);
    score += 2;
    if (g.name.en === 'Amirdha' || g.name.en === 'Dhanam') { score += 1; reasons.push('strong gowri (Amirdha/Dhanam)'); }

    if (ACTIVITY_NAKSHATRAS[activity].includes(p.nakshatra.index)) {
      score += 3;
      reasons.push(`Moon in ${p.nakshatra.name.en} (${p.nakshatra.name.ta}) — favourable for ${ACTIVITY_NAMES[activity].en}`);
    }
    const t = tithiPenalty(p.tithi.index);
    score += t.points;
    if (t.reason) (t.points < 0 ? cautions : reasons).push(`${p.tithi.name.en}: ${t.reason}`);

    const wd = ACTIVITY_WEEKDAYS[activity];
    if (wd.good.includes(p.weekday.index)) { score += 1; reasons.push(`${p.weekday.name.en} is favourable for this activity`); }
    if (wd.bad.includes(p.weekday.index)) { score -= 2; cautions.push(`${p.weekday.name.en} is traditionally avoided for this activity`); }

    if (p.yoga.inauspicious) { score -= 2; cautions.push(`inauspicious nithya yoga ${p.yoga.name.en}`); }
    if (p.karana.vishti) { score -= 2; cautions.push('Vishti (Bhadra) karana in force'); }
    if (overlaps(g, p.abhijit) && !p.abhijit.avoid) { score += 1; reasons.push('overlaps Abhijit muhurtham'); }

    out.push({
      ...g,
      date: p.dateLocal,
      score,
      reasons,
      cautions,
      gowriName: g.name,
      panchangamSummary: {
        tithi: `${p.tithi.name.en} (${p.tithi.pakshaName.en})`,
        nakshatra: `${p.nakshatra.name.en} pada ${p.nakshatra.pada}`,
        yoga: p.yoga.name.en,
        weekday: p.weekday.name.en,
      },
    });
  }
  return out;
}

/** Human-readable summary of why a nakshatra suits an activity (for UI). */
export function activityNakshatraNames(activity: MuhurthamActivity): LocalizedName[] {
  return ACTIVITY_NAKSHATRAS[activity].map((i) => NAKSHATRAS[i].name);
}
