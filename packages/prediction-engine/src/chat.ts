/**
 * Rule-based horoscope chat: maps a free-text question to computed chart
 * artefacts (predictions, dasa, doshas, panchang-independent facts) and
 * answers from them — with the same factor citations. No generative text;
 * every sentence traces to a computed value, so answers never contradict
 * the chart. (An LLM can be layered on top; this works offline.)
 */
import type { FullHoroscope } from '@jothidam/astro-engine';
import { PLANET_NAMES, RASIS } from '@jothidam/astro-engine';
import { predictDomain, marriageProfile } from './predictions.js';
import { periodicForecast } from './timeline.js';
import type { Domain } from './types.js';

export interface ChatAnswer {
  question: string;
  matchedIntent: string;
  answer: string;
  factors: string[];
  confidence: number;
}

const INTENTS: { intent: string; domain?: Exclude<Domain, 'general'>; patterns: RegExp }[] = [
  { intent: 'marriage', domain: 'marriage', patterns: /marri|wedding|spouse|husband|wife|கல்யாண|திருமண|மண/i },
  { intent: 'career', domain: 'career', patterns: /career|job|work|promotion|business|profession|வேலை|தொழில்|உத்தியோக/i },
  { intent: 'wealth', domain: 'wealth', patterns: /money|wealth|finance|rich|income|property|பணம்|செல்வ|சொத்து/i },
  { intent: 'health', domain: 'health', patterns: /health|disease|illness|body|உடல்|நோய்|ஆரோக்கிய/i },
  { intent: 'education', domain: 'education', patterns: /educat|study|studies|exam|degree|படிப்பு|கல்வி|தேர்வு/i },
  { intent: 'children', domain: 'children', patterns: /child|children|baby|progeny|son|daughter|குழந்தை|பிள்ளை/i },
  { intent: 'foreign', domain: 'foreign', patterns: /foreign|abroad|visa|overseas|migrat|settle|வெளிநாடு|வெளிநாட்/i },
  { intent: 'dasa', patterns: /dasa|dasha|bhukti|period|திசை|புத்தி/i },
  { intent: 'dosha', patterns: /dosh|manglik|sarpa|செவ்வாய்|தோஷ/i },
  { intent: 'today', patterns: /today|now|current|this week|this month|இன்று|இப்போது/i },
  { intent: 'lagna', patterns: /lagna|ascendant|rasi|moon sign|star|nakshatra|லக்ன|ராசி|நட்சத்திர/i },
];

export function answerQuestion(h: FullHoroscope, question: string, now: Date): ChatAnswer {
  const hit = INTENTS.find((i) => i.patterns.test(question));

  if (hit?.domain) {
    const p = predictDomain(h, hit.domain);
    const extra = hit.domain === 'marriage'
      ? (() => {
        const m = marriageProfile(h);
        return m.ageBand
          ? ` The strongest marriage window is age ${m.ageBand.from}–${m.ageBand.to} (${m.ageBand.basis}). `
          + `${m.loveLeaning ? 'The 7th-house pattern leans toward a self-chosen match.' : 'The pattern leans toward an arranged match.'}`
          : '';
      })()
      : '';
    return {
      question,
      matchedIntent: hit.intent,
      answer: `${p.headline.en} (score ${p.score}/100). ${p.detail}${extra}`
        + (p.timing[0] ? ` Best upcoming window: ${p.timing[0].label}.` : ''),
      factors: p.factors.slice(0, 6).map((f) => f.text),
      confidence: p.explanation.confidence,
    };
  }

  switch (hit?.intent) {
    case 'dasa': {
      const c = h.dasa.current;
      if (!c) return { question, matchedIntent: 'dasa', answer: 'The reference date is outside the computed 120-year dasa span.', factors: [], confidence: 0.9 };
      return {
        question,
        matchedIntent: 'dasa',
        answer: `You are running ${PLANET_NAMES[c.mahadasa.period.lord].en} mahadasa `
          + `(${c.mahadasa.period.start.toISOString().slice(0, 10)} → ${c.mahadasa.period.end.toISOString().slice(0, 10)}), `
          + `${PLANET_NAMES[c.bhukti.period.lord].en} bhukti, ${PLANET_NAMES[c.antara.period.lord].en} antara. `
          + `Remaining in this bhukti: ${c.bhukti.remaining.years}y ${c.bhukti.remaining.months}m ${c.bhukti.remaining.days}d.`,
        factors: [`janma nakshatra ${h.birthDetails.janmaNakshatra.name.en} → starting lord ${PLANET_NAMES[h.dasa.tree.mahadasas[0].lord].en}`],
        confidence: 0.95,
      };
    }
    case 'dosha': {
      const present = h.doshas.filter((d) => d.present);
      return {
        question,
        matchedIntent: 'dosha',
        answer: present.length
          ? `Doshas present: ${present.map((d) => `${d.name.en}${d.cancelled ? ' (cancelled)' : ''} — severity ${(d.severity * 100).toFixed(0)}%`).join('; ')}. See the remedies section for pariharam.`
          : 'No classical dosha is present in this chart.',
        factors: present.map((d) => d.explanation.method),
        confidence: 0.9,
      };
    }
    case 'today': {
      const f = periodicForecast(h, 'daily', now);
      return { question, matchedIntent: 'today', answer: f.summary, factors: f.factors.slice(0, 5).map((x) => x.text), confidence: 0.7 };
    }
    case 'lagna': {
      return {
        question,
        matchedIntent: 'lagna',
        answer: `Lagna: ${h.birthDetails.lagna.name.en} (${h.birthDetails.lagna.name.ta}) at ${h.birthDetails.lagna.degree}. `
          + `Moon sign: ${h.birthDetails.moonRasi.name.en}. Janma nakshatra: ${h.birthDetails.janmaNakshatra.name.en} `
          + `pada ${h.birthDetails.janmaNakshatra.pada} (lord ${PLANET_NAMES[h.birthDetails.janmaNakshatra.lord].en}). `
          + `Lagna lord ${PLANET_NAMES[RASIS[h.birthDetails.lagna.rasi].lord].en}.`,
        factors: [h.explanation.method],
        confidence: 1,
      };
    }
    default: {
      const p = predictDomain(h, 'career');
      return {
        question,
        matchedIntent: 'general',
        answer: 'I can answer about marriage, career, wealth, health, education, children, foreign chances, '
          + 'your dasa periods, doshas, today\'s outlook, or your lagna/nakshatra. '
          + `For example — career: ${p.headline.en.toLowerCase()} (score ${p.score}/100).`,
        factors: [],
        confidence: 0.5,
      };
    }
  }
}
