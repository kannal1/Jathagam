/**
 * Graha samyoga (இணைவு/பார்வை) rules of the Tamil school.
 *
 * "Association" between two grahas = same-sign conjunction OR either graha
 * casting its full drishti on the other's sign (GRAHA_DRISHTI; one-way
 * suffices — documented convention).
 *
 * Pair rules (cross-group contamination — give bad results):
 *  1. Guru + Sukran        -> no good results; adverse outcomes.
 *  2. Sani + Chandran      -> ill health; slave-like toil without reward.
 *  3. Sevvai + Budhan      -> mental agitation / frustration.
 *
 * Group rules (pure in-group association — yogam):
 *  4. Guru, Sevvai, Chandran, Suriyan associated among themselves with NO
 *     association from any other graha  -> auspicious native (yogam).
 *  5. Sani, Sukran, Budhan, Rahu associated among themselves with NO
 *     association from any other graha  -> yogam.
 */
import { GRAHAS, GRAHA_DRISHTI, PLANET_NAMES } from '../core/constants.js';
import type {
  Explanation, GrahaId, LocalizedName, PlanetPosition, RasiChart,
} from '../core/types.js';

export type SamyogaKey =
  | 'guru_sukra_dosha' | 'sani_chandra_dosha' | 'sevvai_budha_dosha'
  | 'deva_group_yoga' | 'asura_group_yoga';

export interface SamyogaAssociation {
  a: GrahaId;
  b: GrahaId;
  how: 'conjunction' | 'aspect';
}

export interface SamyogaResult {
  key: SamyogaKey;
  name: LocalizedName;
  type: 'pair' | 'group';
  /** 'bad' pair rules; 'good' group yogas. */
  polarity: 'good' | 'bad';
  present: boolean;
  participants: GrahaId[];
  associations: SamyogaAssociation[];
  effect: LocalizedName;
  /** severity (pairs) or yoga strength (groups), 0..1. */
  strength: number;
  /** For groups: which outside association broke the purity (if any). */
  brokenBy: SamyogaAssociation[];
  explanation: Explanation;
}

export const DEVA_GROUP: GrahaId[] = ['jupiter', 'mars', 'moon', 'sun'];
export const ASURA_GROUP: GrahaId[] = ['saturn', 'venus', 'mercury', 'rahu'];

const PAIR_RULES: {
  key: SamyogaKey; pair: [GrahaId, GrahaId]; severity: number;
  name: LocalizedName; effect: LocalizedName;
}[] = [
  {
    key: 'guru_sukra_dosha',
    pair: ['jupiter', 'venus'],
    severity: 0.6,
    name: { en: 'Guru–Sukran association', ta: 'குரு–சுக்கிரன் இணைவு/பார்வை' },
    effect: {
      en: 'Does not give good results; brings adverse outcomes.',
      ta: 'நல்ல பலன்களை தராது; கெடு பலன்களை தரும்.',
    },
  },
  {
    key: 'sani_chandra_dosha',
    pair: ['saturn', 'moon'],
    severity: 0.8,
    name: { en: 'Sani–Chandran association', ta: 'சனி–சந்திரன் சேர்க்கை/பார்வை' },
    effect: {
      en: 'Bodily comfort suffers; slave-like toil yields little reward.',
      ta: 'உடல் சுகம் கிடைக்காது; அடிமை போல் உழைப்பு கொடுத்தும் பலன் கிடைக்காது.',
    },
  },
  {
    key: 'sevvai_budha_dosha',
    pair: ['mars', 'mercury'],
    severity: 0.6,
    name: { en: 'Sevvai–Budhan association', ta: 'செவ்வாய்–புதன் இணைவு/பார்வை' },
    effect: {
      en: 'Mental agitation and frustration (despondency).',
      ta: 'மன கலக்கம் அல்லது விரக்தியை கொடுக்கும்.',
    },
  },
];

const GROUP_RULES: {
  key: SamyogaKey; group: GrahaId[]; name: LocalizedName; effect: LocalizedName;
}[] = [
  {
    key: 'deva_group_yoga',
    group: DEVA_GROUP,
    name: { en: 'Guru–Sevvai–Chandran–Suriyan pure group', ta: 'குரு–செவ்வாய்–சந்திரன்–சூரியன் தூய கூட்டு' },
    effect: {
      en: 'These grahas associated among themselves, untouched by others — an auspicious (yoga) native.',
      ta: 'இக்கிரகங்கள் தமக்குள் இணைந்து/பார்வை பெற்று, பிற கிரக தொடர்பின்றி இருந்தால் — யோகமான ஜாதகர்.',
    },
  },
  {
    key: 'asura_group_yoga',
    group: ASURA_GROUP,
    name: { en: 'Sani–Sukran–Budhan–Rahu pure group', ta: 'சனி–சுக்கிரன்–புதன்–ராகு தூய கூட்டு' },
    effect: {
      en: 'These grahas associated among themselves, untouched by others — yogam.',
      ta: 'இக்கிரகங்கள் தமக்குள் இணைந்து/பார்வை பெற்று, பிற கிரக தொடர்பின்றி இருந்தால் — யோகம்.',
    },
  },
];

/** Does graha `a` cast its drishti on rasi `rasi`? */
function aspectsRasi(a: PlanetPosition, rasi: number): boolean {
  return (GRAHA_DRISHTI[a.id as GrahaId] ?? [7]).some((n) => (a.rasi + n - 1) % 12 === rasi);
}

/** Association: same sign, or either aspects the other's sign. */
function associationOf(a: PlanetPosition, b: PlanetPosition): SamyogaAssociation | null {
  if (a.rasi === b.rasi) return { a: a.id as GrahaId, b: b.id as GrahaId, how: 'conjunction' };
  if (aspectsRasi(a, b.rasi) || aspectsRasi(b, a.rasi)) {
    return { a: a.id as GrahaId, b: b.id as GrahaId, how: 'aspect' };
  }
  return null;
}

function explain(method: string, meaning: string, factors: string[]): Explanation {
  return { method, meaning, factors, confidence: 0.85 };
}

/** Evaluate all five samyoga rules against a chart. */
export function detectSamyoga(chart: RasiChart): SamyogaResult[] {
  const byId = new Map<GrahaId, PlanetPosition>();
  for (const p of chart.planets) {
    if (GRAHAS.includes(p.id as GrahaId)) byId.set(p.id as GrahaId, p);
  }
  const assoc = (x: GrahaId, y: GrahaId): SamyogaAssociation | null => {
    const a = byId.get(x);
    const b = byId.get(y);
    return a && b ? associationOf(a, b) : null;
  };

  const results: SamyogaResult[] = [];

  // --- pair rules -----------------------------------------------------------
  for (const rule of PAIR_RULES) {
    const hit = assoc(rule.pair[0], rule.pair[1]);
    results.push({
      key: rule.key,
      name: rule.name,
      type: 'pair',
      polarity: 'bad',
      present: hit !== null,
      participants: hit ? [...rule.pair] : [],
      associations: hit ? [hit] : [],
      effect: rule.effect,
      strength: hit ? (hit.how === 'conjunction' ? rule.severity : rule.severity * 0.8) : 0,
      brokenBy: [],
      explanation: explain(
        `${PLANET_NAMES[rule.pair[0]].en} and ${PLANET_NAMES[rule.pair[1]].en} checked for same-sign `
        + 'conjunction or full drishti (either direction). '
        + (hit ? `Found: ${hit.how} (${PLANET_NAMES[hit.a].en} ↔ ${PLANET_NAMES[hit.b].en}).` : 'No association found.'),
        hit ? rule.effect.en : 'This pair rule does not apply to the chart.',
        hit ? [`association: ${hit.how}`] : ['no conjunction', 'no mutual drishti'],
      ),
    });
  }

  // --- group purity rules ---------------------------------------------------
  for (const rule of GROUP_RULES) {
    // In-group associations.
    const inGroup: SamyogaAssociation[] = [];
    for (let i = 0; i < rule.group.length; i++) {
      for (let j = i + 1; j < rule.group.length; j++) {
        const hit = assoc(rule.group[i], rule.group[j]);
        if (hit) inGroup.push(hit);
      }
    }
    const participants = [...new Set(inGroup.flatMap((x) => [x.a, x.b]))];

    // Purity: no participating member may associate with ANY outside graha.
    const outsiders = GRAHAS.filter((g) => !rule.group.includes(g));
    const brokenBy: SamyogaAssociation[] = [];
    for (const member of participants) {
      for (const other of outsiders) {
        const hit = assoc(member, other);
        if (hit) brokenBy.push(hit);
      }
    }

    const present = participants.length >= 2 && brokenBy.length === 0;
    const strength = present ? (participants.length === 2 ? 0.6 : participants.length === 3 ? 0.8 : 0.95) : 0;

    results.push({
      key: rule.key,
      name: rule.name,
      type: 'group',
      polarity: 'good',
      present,
      participants: present ? participants : [],
      associations: inGroup,
      effect: rule.effect,
      strength,
      brokenBy,
      explanation: explain(
        `Checked associations among ${rule.group.map((g) => PLANET_NAMES[g].en).join(', ')} `
        + `(${inGroup.length} in-group link(s), ${participants.length} participating), then verified `
        + 'that no participating member is associated with any graha outside the group. '
        + (brokenBy.length > 0
          ? `Purity broken by: ${brokenBy.map((x) => `${PLANET_NAMES[x.a].en} ↔ ${PLANET_NAMES[x.b].en} (${x.how})`).join('; ')}.`
          : present ? 'Purity holds.' : 'Fewer than two members associate.'),
        present ? rule.effect.en : 'This group yoga is not formed in the chart.',
        [
          ...inGroup.map((x) => `in-group: ${x.a} ↔ ${x.b} (${x.how})`),
          ...brokenBy.map((x) => `outside contact: ${x.a} ↔ ${x.b} (${x.how})`),
        ],
      ),
    });
  }

  return results;
}
