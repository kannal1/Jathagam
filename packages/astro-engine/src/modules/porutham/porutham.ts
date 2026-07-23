/**
 * The 10 Tamil marriage poruthams (thirumana porutham).
 *
 * Counting convention (documented): counts run from the BRIDE's janma
 * nakshatra to the groom's, inclusive — the traditional Tamil practice of
 * "பெண் நட்சத்திரத்திலிருந்து எண்ணுதல்". Rajju and Nadi are veto-class:
 * their failure is flagged prominently regardless of the total score.
 */
import { RASIS, houseCountBetween } from '../../core/constants.js';
import { NAKSHATRAS } from '../../core/nakshatra-data.js';
import type { Explanation, LocalizedName } from '../../core/types.js';
import {
  GANA_NAMES, GANA_OF, GANA_SCORE, MAHENDRA_COUNTS, NADI_NAMES, NADI_OF,
  RAJJU_NAMES, RAJJU_OF, RAJJU_SEVERITY, VASYA_OF, YONI_NAMES, YONI_OF,
  isVedha, yoniScore,
} from './porutham-data.js';

export interface PersonStar {
  /** 0..26 */
  nakshatra: number;
  /** 1..4 */
  pada?: number;
  /** 0..11 — moon sign; derived from nakshatra+pada when omitted. */
  rasi?: number;
}

export interface PoruthamItem {
  key: string;
  name: LocalizedName;
  /** 0..1 (0.5 = partial). */
  score: number;
  obtained: boolean;
  /** Rajju/Nadi failures are veto-class. */
  veto: boolean;
  reason: string;
  reasonTa: string;
}

export interface PoruthamReport {
  bride: { nakshatra: number; nakshatraName: LocalizedName; rasi: number; rasiName: LocalizedName };
  groom: { nakshatra: number; nakshatraName: LocalizedName; rasi: number; rasiName: LocalizedName };
  items: PoruthamItem[];
  total: number;
  maxTotal: number;
  percentage: number;
  verdict: LocalizedName;
  vetoFlags: string[];
  explanation: Explanation;
}

/** Moon rasi from nakshatra + pada (each pada = 3°20'; 9 padas per rasi). */
export function rasiFromNakshatraPada(nakshatra: number, pada = 1): number {
  const padaIndex = nakshatra * 4 + (pada - 1); // 0..107
  return Math.floor(padaIndex / 9) % 12;
}

/** Inclusive count from one nakshatra to another (1..27). */
export function nakshatraCount(from: number, to: number): number {
  return ((to - from + 27) % 27) + 1;
}

function resolve(p: PersonStar) {
  const rasi = p.rasi ?? rasiFromNakshatraPada(p.nakshatra, p.pada ?? 1);
  return { nakshatra: p.nakshatra, rasi };
}

export function computePorutham(brideIn: PersonStar, groomIn: PersonStar): PoruthamReport {
  const bride = resolve(brideIn);
  const groom = resolve(groomIn);
  const count = nakshatraCount(bride.nakshatra, groom.nakshatra);
  const items: PoruthamItem[] = [];

  // 1. Dina — count mod 9 in {2,4,6,8,0} good; 1 (janma) partial.
  {
    const r = count % 9;
    const good = [0, 2, 4, 6, 8].includes(r);
    const partial = r === 1;
    items.push({
      key: 'dina',
      name: { en: 'Dina Porutham', ta: 'தின பொருத்தம்' },
      score: good ? 1 : partial ? 0.5 : 0,
      obtained: good || partial,
      veto: false,
      reason: `Count from bride's star to groom's = ${count}; ${count} mod 9 = ${r} — `
        + (good ? 'favourable (2,4,6,8,0)' : partial ? 'janma remainder (1): partial' : 'unfavourable (3,5,7)'),
      reasonTa: good ? 'தின பொருத்தம் உண்டு' : partial ? 'பகுதி பொருத்தம்' : 'தின பொருத்தம் இல்லை',
    });
  }

  // 2. Gana
  {
    const gb = GANA_OF[bride.nakshatra];
    const gg = GANA_OF[groom.nakshatra];
    const score = GANA_SCORE[gb][gg];
    items.push({
      key: 'gana',
      name: { en: 'Gana Porutham', ta: 'கண பொருத்தம்' },
      score,
      obtained: score >= 0.5,
      veto: false,
      reason: `Bride ${GANA_NAMES[gb].en}, groom ${GANA_NAMES[gg].en} — `
        + (score === 1 ? 'harmonious temperaments' : score === 0.5 ? 'acceptable with adjustment' : 'clashing temperaments (deva-rakshasa class)'),
      reasonTa: `${GANA_NAMES[gb].ta} + ${GANA_NAMES[gg].ta}`,
    });
  }

  // 3. Mahendra — count in {4,7,10,13,16,19,22,25}
  {
    const ok = MAHENDRA_COUNTS.includes(count);
    items.push({
      key: 'mahendra',
      name: { en: 'Mahendra Porutham', ta: 'மகேந்திர பொருத்தம்' },
      score: ok ? 1 : 0,
      obtained: ok,
      veto: false,
      reason: `Count ${count} ${ok ? 'is' : 'is not'} one of ${MAHENDRA_COUNTS.join(',')} — `
        + (ok ? 'supports progeny and protection' : 'no mahendra support (not a bar by itself)'),
      reasonTa: ok ? 'மகேந்திர பொருத்தம் உண்டு' : 'மகேந்திர பொருத்தம் இல்லை',
    });
  }

  // 4. Sthree Dheergam — count > 13 full; 8..13 partial.
  {
    const full = count > 13;
    const partial = count >= 8 && count <= 13;
    items.push({
      key: 'sthree_dheergam',
      name: { en: 'Sthree Dheergam', ta: 'ஸ்திரீ தீர்க்கம்' },
      score: full ? 1 : partial ? 0.5 : 0,
      obtained: full || partial,
      veto: false,
      reason: `Count ${count}: ${full ? '> 13 — full sthree dheergam (bride\'s wellbeing assured)'
        : partial ? '8-13 — acceptable by the lenient school' : '<= 7 — lacking'}`,
      reasonTa: full ? 'ஸ்திரீ தீர்க்கம் உண்டு' : partial ? 'பகுதி பொருத்தம்' : 'ஸ்திரீ தீர்க்கம் இல்லை',
    });
  }

  // 5. Yoni
  {
    const yb = YONI_OF[bride.nakshatra];
    const yg = YONI_OF[groom.nakshatra];
    const score = yoniScore(yb, yg);
    items.push({
      key: 'yoni',
      name: { en: 'Yoni Porutham', ta: 'யோனி பொருத்தம்' },
      score,
      obtained: score >= 0.5,
      veto: false,
      reason: `Bride yoni ${YONI_NAMES[yb].en}, groom ${YONI_NAMES[yg].en} — `
        + (score === 1 ? 'same yoni: excellent physical harmony' : score === 0.5 ? 'neutral pairing' : 'enemy yonis'),
      reasonTa: `${YONI_NAMES[yb].ta} + ${YONI_NAMES[yg].ta}`,
    });
  }

  // 6. Rasi — from bride's moon sign to groom's.
  {
    const rc = houseCountBetween(bride.rasi, groom.rasi);
    const bad = rc === 6 || rc === 8 || rc === 2 || rc === 12;
    const excellent = rc === 7;
    items.push({
      key: 'rasi',
      name: { en: 'Rasi Porutham', ta: 'ராசி பொருத்தம்' },
      score: excellent ? 1 : bad ? 0 : 1,
      obtained: !bad,
      veto: false,
      reason: `Groom's rasi is ${rc} from bride's — `
        + (excellent ? '7th: ideal mutual attraction' : bad
          ? (rc === 6 || rc === 8 ? 'shashtashtama (6/8): discord' : 'dwirdwadasa (2/12): drain')
          : 'favourable placement'),
      reasonTa: excellent ? 'சிறந்த ராசி பொருத்தம்' : bad ? 'ராசி பொருத்தம் இல்லை' : 'ராசி பொருத்தம் உண்டு',
    });
  }

  // 7. Rajju — same group is a veto-class failure.
  {
    const rb = RAJJU_OF[bride.nakshatra];
    const rg = RAJJU_OF[groom.nakshatra];
    const same = rb === rg;
    items.push({
      key: 'rajju',
      name: { en: 'Rajju Porutham', ta: 'ரஜ்ஜு பொருத்தம்' },
      score: same ? 0 : 1,
      obtained: !same,
      veto: same,
      reason: same
        ? `Both in ${RAJJU_NAMES[rb].en} — same rajju (severity ${(RAJJU_SEVERITY[rb] * 100).toFixed(0)}%): traditionally a bar to the match`
        : `Bride ${RAJJU_NAMES[rb].en}, groom ${RAJJU_NAMES[rg].en} — different rajjus: longevity of the union protected`,
      reasonTa: same ? 'ரஜ்ஜு தோஷம்!' : 'ரஜ்ஜு பொருத்தம் உண்டு',
    });
  }

  // 8. Vedha
  {
    const clash = isVedha(bride.nakshatra, groom.nakshatra);
    items.push({
      key: 'vedha',
      name: { en: 'Vedha Porutham', ta: 'வேதை பொருத்தம்' },
      score: clash ? 0 : 1,
      obtained: !clash,
      veto: false,
      reason: clash
        ? `${NAKSHATRAS[bride.nakshatra].name.en} and ${NAKSHATRAS[groom.nakshatra].name.en} are a vedha (mutually afflicting) pair`
        : 'The stars are not a vedha pair',
      reasonTa: clash ? 'வேதை தோஷம்!' : 'வேதை பொருத்தம் உண்டு',
    });
  }

  // 9. Vasya — either direction counts.
  {
    const forward = VASYA_OF[bride.rasi].includes(groom.rasi);
    const backward = VASYA_OF[groom.rasi].includes(bride.rasi);
    const ok = forward || backward;
    items.push({
      key: 'vasya',
      name: { en: 'Vasya Porutham', ta: 'வசிய பொருத்தம்' },
      score: ok ? 1 : 0,
      obtained: ok,
      veto: false,
      reason: ok
        ? `${RASIS[forward ? groom.rasi : bride.rasi].name.en} is vasya to ${RASIS[forward ? bride.rasi : groom.rasi].name.en} — natural mutual draw`
        : 'Neither moon sign is vasya to the other (affection must be cultivated)',
      reasonTa: ok ? 'வசிய பொருத்தம் உண்டு' : 'வசிய பொருத்தம் இல்லை',
    });
  }

  // 10. Nadi — same nadi is a veto-class failure.
  {
    const nb = NADI_OF[bride.nakshatra];
    const ng = NADI_OF[groom.nakshatra];
    const same = nb === ng;
    items.push({
      key: 'nadi',
      name: { en: 'Nadi Porutham', ta: 'நாடி பொருத்தம்' },
      score: same ? 0 : 1,
      obtained: !same,
      veto: same,
      reason: same
        ? `Both are ${NADI_NAMES[nb].en} — nadi dosham: traditionally affects health of progeny; a strong bar`
        : `Bride ${NADI_NAMES[nb].en}, groom ${NADI_NAMES[ng].en} — different nadis`,
      reasonTa: same ? 'நாடி தோஷம்!' : 'நாடி பொருத்தம் உண்டு',
    });
  }

  const total = items.reduce((s, i) => s + i.score, 0);
  const maxTotal = items.length;
  const percentage = Math.round((total / maxTotal) * 100);
  const vetoFlags = items.filter((i) => i.veto).map((i) => i.name.en);
  const verdict: LocalizedName = vetoFlags.length > 0
    ? { en: `Caution: ${vetoFlags.join(' & ')} dosham`, ta: 'எச்சரிக்கை: தோஷம் உள்ளது' }
    : total >= 8 ? { en: 'Uthamam (excellent match)', ta: 'உத்தமம்' }
      : total >= 5 ? { en: 'Madhyamam (acceptable match)', ta: 'மத்திமம்' }
        : { en: 'Adhamam (poor match)', ta: 'அதமம்' };

  return {
    bride: { nakshatra: bride.nakshatra, nakshatraName: NAKSHATRAS[bride.nakshatra].name, rasi: bride.rasi, rasiName: RASIS[bride.rasi].name },
    groom: { nakshatra: groom.nakshatra, nakshatraName: NAKSHATRAS[groom.nakshatra].name, rasi: groom.rasi, rasiName: RASIS[groom.rasi].name },
    items,
    total,
    maxTotal,
    percentage,
    verdict,
    vetoFlags,
    explanation: {
      method: `All 10 poruthams computed counting from the bride's star (${NAKSHATRAS[bride.nakshatra].name.en}) `
        + `to the groom's (${NAKSHATRAS[groom.nakshatra].name.en}), inclusive count = ${count}. `
        + 'Each porutham scores 0/0.5/1 by its classical table; Rajju and Nadi are veto-class.',
      meaning: `${total.toFixed(1)}/10 (${percentage}%): ${verdict.en}.`,
      factors: items.map((i) => `${i.name.en}: ${i.score} — ${i.reason}`),
      confidence: 0.95,
    },
  };
}

/** Compatibility of one nakshatra against all 27 (for search/browse UI). */
export function nakshatraCompatibilityRow(
  brideNakshatra: number,
): { groomNakshatra: number; name: LocalizedName; total: number; percentage: number }[] {
  return NAKSHATRAS.map((n) => {
    const r = computePorutham({ nakshatra: brideNakshatra }, { nakshatra: n.index });
    return { groomNakshatra: n.index, name: n.name, total: r.total, percentage: r.percentage };
  });
}

/**
 * Manglik (chevvai) cross-check between two charts' dosha verdicts:
 * matched when both or neither are Manglik (cancelled counts as half).
 */
export function manglikMatch(
  bride: { present: boolean; cancelled: boolean },
  groom: { present: boolean; cancelled: boolean },
): { compatible: boolean; note: string } {
  const b = bride.present && !bride.cancelled;
  const g = groom.present && !groom.cancelled;
  if (b === g) {
    return {
      compatible: true,
      note: b
        ? 'Both charts carry chevvai dosham — traditionally the doshams cancel each other.'
        : 'Neither chart carries effective chevvai dosham.',
    };
  }
  return {
    compatible: false,
    note: `${b ? 'Bride' : 'Groom'} alone carries effective chevvai dosham — pariharam or careful matching advised.`,
  };
}
