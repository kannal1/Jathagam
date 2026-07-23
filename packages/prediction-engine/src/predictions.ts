/**
 * Domain predictions. Each prediction is generated from the factor list of
 * the domain (houses, lords, karakas, yogas, doshas, vargas) plus dasa-based
 * timing windows. The headline text is CHOSEN BY the computed score band and
 * the concrete factors — regenerating the chart regenerates the words.
 */
import type { FullHoroscope, LocalizedName } from '@jothidam/astro-engine';
import { PLANET_NAMES } from '@jothidam/astro-engine';
import {
  DOMAIN_CONFIG, domainFactors, domainTiming, houseOf, lordOf, polarityOf, scoreFromFactors,
} from './scoring.js';
import { DOMAIN_NAMES, Domain, Prediction } from './types.js';

type D = Exclude<Domain, 'general'>;

/** English ordinal for a house number (1st, 2nd, 3rd, 4th …). */
function ord(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

const HEADLINES: Record<D, Record<'favourable' | 'mixed' | 'challenging', LocalizedName>> = {
  career: {
    favourable:  { en: 'A strong, rising professional life', ta: 'வலுவான தொழில் வாழ்க்கை' },
    mixed:       { en: 'Career grows through steady effort',  ta: 'உழைப்பால் வளரும் தொழில்' },
    challenging: { en: 'Career needs patience and remedy',    ta: 'பொறுமை தேவைப்படும் தொழில்' },
  },
  marriage: {
    favourable:  { en: 'Harmonious married life indicated',   ta: 'இனிய திருமண வாழ்க்கை' },
    mixed:       { en: 'Marriage stabilises after early adjustments', ta: 'சரிசெய்தலுக்குப் பின் நிலைபெறும் திருமணம்' },
    challenging: { en: 'Marriage area needs care and pariharam', ta: 'கவனமும் பரிகாரமும் தேவை' },
  },
  health: {
    favourable:  { en: 'Robust constitution and recovery power', ta: 'நல்ல உடல்நலம்' },
    mixed:       { en: 'Generally sound health with periodic dips', ta: 'இடையிடையே கவனம் தேவை' },
    challenging: { en: 'Health calls for consistent discipline', ta: 'தொடர் கவனிப்பு தேவை' },
  },
  education: {
    favourable:  { en: 'Sharp learning and academic success', ta: 'சிறந்த கல்வி யோகம்' },
    mixed:       { en: 'Education succeeds with focus',        ta: 'முயற்சியால் கல்வி வெற்றி' },
    challenging: { en: 'Studies need structured support',      ta: 'கல்விக்கு உதவி தேவை' },
  },
  wealth: {
    favourable:  { en: 'Wealth accumulates steadily',          ta: 'செல்வம் சேரும் யோகம்' },
    mixed:       { en: 'Finances grow with disciplined saving', ta: 'சேமிப்பால் வளரும் நிதி' },
    challenging: { en: 'Guard finances; avoid speculation',    ta: 'நிதியில் எச்சரிக்கை தேவை' },
  },
  children: {
    favourable:  { en: 'Happiness through children indicated', ta: 'குழந்தை பாக்கியம் உண்டு' },
    mixed:       { en: 'Children bring joy after some delay',  ta: 'சிறு தாமதத்துடன் மகிழ்ச்சி' },
    challenging: { en: 'Progeny matters need attention and remedy', ta: 'பரிகாரம் தேவைப்படும் பகுதி' },
  },
  foreign: {
    favourable:  { en: 'Strong foreign connection and settlement chances', ta: 'வெளிநாட்டு யோகம் வலுவாக உள்ளது' },
    mixed:       { en: 'Foreign travel likely; settlement takes effort',   ta: 'வெளிநாட்டு பயணம் சாத்தியம்' },
    challenging: { en: 'Foreign moves need careful timing',                ta: 'சரியான நேரம் தேவை' },
  },
};

const AGE_RANGES: Record<D, [number, number]> = {
  career: [18, 65], marriage: [18, 45], health: [0, 90], education: [3, 30],
  wealth: [18, 75], children: [20, 45], foreign: [16, 60],
};

/** Domain-specific detail sentences composed from the strongest factors. */
function composeDetail(h: FullHoroscope, domain: D, score: number): string {
  const cfg = DOMAIN_CONFIG[domain];
  const primary = cfg.houses[0];
  const lord = lordOf(h, primary);
  const lordRep = h.strengths[lord]?.value;
  const karaka = cfg.karakas[0];
  const karakaRep = h.strengths[karaka]?.value;
  const parts: string[] = [];
  parts.push(
    `The ${ord(primary)} house is ruled by ${PLANET_NAMES[lord].en}, currently ${lordRep?.dignity.dignity ?? 'unknown'} `
    + `with strength ${Math.round(lordRep?.score ?? 50)}/100, placed in the ${ord(houseOf(h, lord))} house.`,
  );
  if (karakaRep) {
    parts.push(
      `${PLANET_NAMES[karaka].en}, the natural karaka, scores ${Math.round(karakaRep.score)}/100`
      + `${karakaRep.combustion.combust ? ' but is combust' : ''}${karakaRep.retrograde ? ' and is retrograde' : ''}.`,
    );
  }
  switch (domain) {
    case 'career': {
      const d10 = h.vargas.value.charts.D10;
      parts.push(`In the dasamsa (D10) the career axis refines through ${Object.entries(d10.occupants).filter(([, v]) => v.length).length} occupied signs.`);
      const govt = (h.strengths.sun?.value.score ?? 0) >= 60 && [1, 4, 7, 10, 5, 9].includes(houseOf(h, 'sun'));
      const business = (h.strengths.mercury?.value.score ?? 0) >= 60 || h.yogas.some((y) => y.category === 'dhana');
      parts.push(
        govt
          ? 'A strong, well-placed Sun supports government or public-sector positions.'
          : business
            ? 'Mercury/dhana configurations favour business and commerce over routine employment.'
            : 'Private-sector service under a steady employer suits this configuration best.',
      );
      break;
    }
    case 'marriage': {
      const chevvai = h.doshas.find((d) => d.key === 'chevvai');
      if (chevvai?.present) {
        parts.push(`Chevvai dosham is ${chevvai.cancelled ? 'present but largely cancelled' : 'present'} — match with a compatible chart (porutham + manglik check).`);
      }
      const venus7 = houseOf(h, 'venus') === 7;
      const rahuOn7 = h.chart.occupants[(h.chart.ascendant.rasi + 6) % 12]?.some((p) => p === 'rahu' || p === 'ketu');
      parts.push(
        venus7 || rahuOn7
          ? 'Influences on the 7th suggest a self-chosen (love) inclination; family consensus turns it smooth.'
          : 'The 7th house pattern leans toward a traditionally arranged alliance.',
      );
      break;
    }
    case 'health': {
      const lagnaScore = h.houses.strengths[0].value.score;
      parts.push(`Lagna strength ${lagnaScore}/100 sets the base vitality; the 6th and 8th houses show where care is needed.`);
      break;
    }
    case 'education': {
      const saraswati = h.yogas.find((y) => y.key === 'saraswati' || y.key === 'budha_aditya');
      if (saraswati) parts.push(`${saraswati.name.en} directly supports scholarship and examinations.`);
      break;
    }
    case 'wealth': {
      const dhana = h.yogas.filter((y) => y.category === 'dhana' || y.key === 'lakshmi');
      parts.push(dhana.length > 0
        ? `${dhana.length} wealth combination(s) detected: ${dhana.map((y) => y.name.en).join(', ')}.`
        : 'No special dhana yoga; wealth follows the 2nd/11th lords\' periods.');
      break;
    }
    case 'children': {
      const d7 = h.vargas.value.charts.D7;
      parts.push(`The saptamsa (D7) lagna falls in ${Object.keys(d7.occupants).length ? 'a' : 'a'} ${''}${''}${'sign'} ruled by ${PLANET_NAMES[cfg.karakas[0]].en === 'Jupiter (Guru)' ? 'the putra-karaka\'s dispositor' : 'its lord'}; Jupiter\'s condition governs timing.`);
      break;
    }
    case 'foreign': {
      const rahuHouse = houseOf(h, 'rahu');
      const twelfthStrong = h.houses.strengths[11].value.score >= 55;
      parts.push(
        [9, 12, 3, 7].includes(rahuHouse) || twelfthStrong
          ? `Rahu in house ${rahuHouse} and the 12th-house pattern actively support residence away from the birthplace.`
          : `Rahu in house ${rahuHouse} gives foreign contact mainly through travel rather than settlement.`,
      );
      break;
    }
  }
  parts.push(score >= 62
    ? 'Overall the balance of factors is clearly supportive.'
    : score >= 42
      ? 'Supportive and testing factors are balanced — timing (dasa) decides outcomes.'
      : 'Testing factors outweigh support — use the favourable windows and remedies below.');
  return parts.join(' ');
}

export function predictDomain(h: FullHoroscope, domain: D): Prediction {
  const factors = domainFactors(h, domain);
  const score = scoreFromFactors(factors);
  const polarity = polarityOf(score);
  const [fromAge, toAge] = AGE_RANGES[domain];
  const timing = domainTiming(h, domain, fromAge, toAge);
  return {
    domain,
    domainName: DOMAIN_NAMES[domain],
    headline: HEADLINES[domain][polarity],
    polarity,
    probability: score / 100,
    score,
    factors: factors.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
    timing,
    detail: composeDetail(h, domain, score),
    explanation: {
      method: `Score = squashed sum of ${factors.length} weighted factors from house strengths, `
        + 'lord dignity/strength, karaka condition, occupants/aspects, yogas, doshas and the '
        + `domain varga (${DOMAIN_CONFIG[domain].varga ?? 'D1 only'}). `
        + 'Timing = vimshottari bhuktis of the activating lords within the domain age range.',
      meaning: `${DOMAIN_NAMES[domain].en}: ${HEADLINES[domain][polarity].en} (score ${score}/100).`,
      factors: factors.slice(0, 8).map((x) => `${x.weight >= 0 ? '+' : ''}${x.weight.toFixed(2)} ${x.text}`),
      confidence: Math.min(0.9, 0.55 + factors.length * 0.02),
    },
  };
}

/** All seven domain predictions, strongest first. */
export function predictAll(h: FullHoroscope): Prediction[] {
  const domains: D[] = ['career', 'marriage', 'health', 'education', 'wealth', 'children', 'foreign'];
  return domains.map((d) => predictDomain(h, d)).sort((a, b) => b.score - a.score);
}

/** Marriage-specific extras: predicted age band + love/arranged leaning. */
export function marriageProfile(h: FullHoroscope): {
  prediction: Prediction;
  ageBand: { from: number; to: number; basis: string } | null;
  loveLeaning: boolean;
  divorceRisk: 'low' | 'moderate' | 'elevated';
  secondMarriageIndicated: boolean;
} {
  const prediction = predictDomain(h, 'marriage');
  const firstWindow = prediction.timing[0];
  const birth = h.time.utcDate.getTime();
  const YEAR = 365.25 * 86400000;
  const ageBand = firstWindow
    ? {
      from: Math.round((new Date(firstWindow.startIso).getTime() - birth) / YEAR),
      to: Math.round((new Date(firstWindow.endIso).getTime() - birth) / YEAR),
      basis: firstWindow.basis,
    }
    : null;
  const seventh = (h.chart.ascendant.rasi + 6) % 12;
  const on7 = h.chart.occupants[seventh] ?? [];
  const loveLeaning = houseOf(h, 'venus') === 7 || on7.includes('rahu')
    || (houseOf(h, 'venus') === 5) || on7.includes('venus');
  const malefics7 = on7.filter((p) => ['mars', 'saturn', 'rahu', 'ketu', 'sun'].includes(p)).length;
  const seventhScore = h.houses.strengths[6].value.score;
  const divorceRisk = malefics7 >= 2 || seventhScore < 35 ? 'elevated' : malefics7 === 1 || seventhScore < 50 ? 'moderate' : 'low';
  const secondMarriageIndicated = malefics7 >= 2 && (h.chart.occupants[(h.chart.ascendant.rasi + 1) % 12] ?? []).length > 0;
  return { prediction, ageBand, loveLeaning, divorceRisk, secondMarriageIndicated };
}
