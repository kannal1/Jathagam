/**
 * Classical yoga detection. Each detector implements the exact textual
 * condition (BPHS / Phaladeepika / Saravali) against the computed chart —
 * nothing is asserted without the geometric condition being true.
 * Whole-sign houses from lagna; inclusive sign counting throughout.
 */
import {
  GRAHA_DRISHTI, GRAHAS, OWN_SIGNS, PLANET_NAMES, RASIS, houseCountBetween,
} from '../core/constants.js';
import { EXALTATION, debilitationRasi } from '../core/constants.js';
import type {
  Explanation, GrahaId, LocalizedName, PlanetPosition, RasiChart,
} from '../core/types.js';
import { navamsaRasiFromQuality } from './vargas.js';
import { isNaturalBenefic, planetDignity } from './strength.js';

export type YogaCategory =
  | 'raja' | 'dhana' | 'chandra' | 'mahapurusha' | 'solar' | 'parivartana' | 'other';

export interface YogaResult {
  key: string;
  name: LocalizedName;
  category: YogaCategory;
  /** 0..1 — how emphatically the condition is met. */
  strength: number;
  participants: GrahaId[];
  housesInvolved: number[];
  explanation: Explanation;
}

// --------------------------------------------------------------------------
// helpers
// --------------------------------------------------------------------------

type Ctx = {
  chart: RasiChart;
  lagnaRasi: number;
  moon: PlanetPosition;
  sun: PlanetPosition;
  byId: Map<GrahaId, PlanetPosition>;
  benefics: Set<GrahaId>;
  malefics: Set<GrahaId>;
  /** house (1..12) of a graha counted from lagna, whole-sign. */
  houseOf: (g: GrahaId) => number;
  /** lord of house n (1..12) from lagna. */
  lordOf: (n: number) => GrahaId;
  dignityOf: (g: GrahaId) => string;
};

function makeCtx(chart: RasiChart): Ctx {
  const byId = new Map<GrahaId, PlanetPosition>();
  for (const p of chart.planets) if (GRAHAS.includes(p.id as GrahaId)) byId.set(p.id as GrahaId, p);
  const lagnaRasi = chart.ascendant.rasi;
  const benefics = new Set<GrahaId>();
  const malefics = new Set<GrahaId>();
  for (const g of GRAHAS) {
    if (!byId.has(g)) continue;
    (isNaturalBenefic(g, chart.planets) ? benefics : malefics).add(g);
  }
  return {
    chart, lagnaRasi, byId, benefics, malefics,
    moon: byId.get('moon')!,
    sun: byId.get('sun')!,
    houseOf: (g) => houseCountBetween(lagnaRasi, byId.get(g)!.rasi),
    lordOf: (n) => RASIS[(lagnaRasi + n - 1) % 12].lord,
    dignityOf: (g) => planetDignity(g, byId.get(g)!.siderealLongitude, chart.planets).dignity,
  };
}

const KENDRA = [1, 4, 7, 10];
const TRIKONA = [1, 5, 9];

function explain(method: string, meaning: string, factors: string[], confidence = 0.9): Explanation {
  return { method, meaning, factors, confidence };
}

function mutualAspect(a: PlanetPosition, b: PlanetPosition): boolean {
  const aAspectsB = GRAHA_DRISHTI[a.id as GrahaId]
    .some((n) => (a.rasi + n - 1) % 12 === b.rasi);
  const bAspectsA = GRAHA_DRISHTI[b.id as GrahaId]
    .some((n) => (b.rasi + n - 1) % 12 === a.rasi);
  return aAspectsB && bAspectsA;
}

function associated(a: PlanetPosition, b: PlanetPosition): 'conjunction' | 'mutual aspect' | null {
  if (a.rasi === b.rasi) return 'conjunction';
  if (mutualAspect(a, b)) return 'mutual aspect';
  return null;
}

function dignityBoost(ctx: Ctx, g: GrahaId): number {
  const d = ctx.dignityOf(g);
  return d === 'exalted' ? 0.25 : d === 'moolatrikona' || d === 'own' ? 0.18
    : d === 'great_friend' || d === 'friend' ? 0.08 : d === 'debilitated' ? -0.25 : 0;
}

// --------------------------------------------------------------------------
// individual yogas
// --------------------------------------------------------------------------

function gajakesari(ctx: Ctx): YogaResult | null {
  const jup = ctx.byId.get('jupiter');
  if (!jup) return null;
  const count = houseCountBetween(ctx.moon.rasi, jup.rasi);
  if (!KENDRA.includes(count)) return null;
  const strength = Math.max(0.1, Math.min(1, 0.6 + dignityBoost(ctx, 'jupiter')));
  return {
    key: 'gajakesari',
    name: { en: 'Gaja Kesari Yoga', ta: 'கஜகேசரி யோகம்' },
    category: 'chandra', strength,
    participants: ['jupiter', 'moon'],
    housesInvolved: [ctx.houseOf('jupiter'), ctx.houseOf('moon')],
    explanation: explain(
      `Jupiter is in the ${count}th (a kendra) from the Moon.`,
      'Grants wisdom, reputation, lasting prosperity and respect of elders; strengthens the mind.',
      [`Jupiter in ${RASIS[jup.rasi].name.en}, Moon in ${RASIS[ctx.moon.rasi].name.en}`,
        `Jupiter dignity: ${ctx.dignityOf('jupiter')}`],
    ),
  };
}

function budhaAditya(ctx: Ctx): YogaResult | null {
  const mer = ctx.byId.get('mercury');
  if (!mer || mer.rasi !== ctx.sun.rasi) return null;
  const orb = Math.abs(((mer.siderealLongitude - ctx.sun.siderealLongitude + 540) % 360) - 180);
  const deep = orb < 3;
  return {
    key: 'budha_aditya',
    name: { en: 'Budha-Aditya Yoga', ta: 'புதாதித்ய யோகம்' },
    category: 'other', strength: deep ? 0.35 : 0.7,
    participants: ['sun', 'mercury'],
    housesInvolved: [ctx.houseOf('sun')],
    explanation: explain(
      `Sun and Mercury conjoin in ${RASIS[ctx.sun.rasi].name.en}${deep ? ' (Mercury deeply combust, weakening the yoga)' : ''}.`,
      'Sharp intellect, administrative and communication skill, success in learning.',
      [`separation ${orb.toFixed(1)}°`],
    ),
  };
}

function chandraMangala(ctx: Ctx): YogaResult | null {
  const mars = ctx.byId.get('mars');
  if (!mars) return null;
  const rel = mars.rasi === ctx.moon.rasi ? 'conjunction'
    : houseCountBetween(mars.rasi, ctx.moon.rasi) === 7 ? 'mutual 7th' : null;
  if (!rel) return null;
  return {
    key: 'chandra_mangala',
    name: { en: 'Chandra-Mangala Yoga', ta: 'சந்திர-மங்கள யோகம்' },
    category: 'chandra', strength: 0.6,
    participants: ['moon', 'mars'],
    housesInvolved: [ctx.houseOf('moon'), ctx.houseOf('mars')],
    explanation: explain(
      `Moon and Mars in ${rel}.`,
      'Earning power and enterprise; wealth through one\'s own effort (needs benefic support to avoid harshness).',
      [`Moon in ${RASIS[ctx.moon.rasi].name.en}, Mars in ${RASIS[mars.rasi].name.en}`],
    ),
  };
}

function adhi(ctx: Ctx): YogaResult | null {
  const spots = [6, 7, 8].map((n) => (ctx.moon.rasi + n - 1) % 12);
  const beneficsThere: GrahaId[] = [];
  let maleficPresent = false;
  for (const g of GRAHAS) {
    const p = ctx.byId.get(g);
    if (!p || g === 'sun' || g === 'moon' || g === 'rahu' || g === 'ketu') continue;
    if (spots.includes(p.rasi)) {
      if (['mercury', 'jupiter', 'venus'].includes(g) && ctx.benefics.has(g)) beneficsThere.push(g);
      else maleficPresent = true;
    }
  }
  const housesOccupied = new Set(
    beneficsThere.map((g) => houseCountBetween(ctx.moon.rasi, ctx.byId.get(g)!.rasi)),
  );
  if (maleficPresent || housesOccupied.size < 2) return null;
  return {
    key: 'adhi',
    name: { en: 'Adhi Yoga', ta: 'அதி யோகம்' },
    category: 'chandra', strength: housesOccupied.size === 3 ? 0.9 : 0.65,
    participants: beneficsThere,
    housesInvolved: [...housesOccupied],
    explanation: explain(
      `Benefics (${beneficsThere.join(', ')}) occupy the 6th/7th/8th from the Moon with no malefic among them.`,
      'Leadership, comfort and victory over rivals; classically gives minister- or commander-like status.',
      beneficsThere.map((g) => `${g} in house ${houseCountBetween(ctx.moon.rasi, ctx.byId.get(g)!.rasi)} from Moon`),
    ),
  };
}

function sunaphaAnapha(ctx: Ctx): YogaResult[] {
  const second = (ctx.moon.rasi + 1) % 12;
  const twelfth = (ctx.moon.rasi + 11) % 12;
  const occupiers = (rasi: number) => GRAHAS.filter((g) => {
    const p = ctx.byId.get(g);
    return p && p.rasi === rasi && !['sun', 'rahu', 'ketu', 'moon'].includes(g);
  });
  const in2 = occupiers(second);
  const in12 = occupiers(twelfth);
  const out: YogaResult[] = [];
  if (in2.length > 0 && in12.length > 0) {
    out.push({
      key: 'durudhara', name: { en: 'Durudhara Yoga', ta: 'துருதரா யோகம்' },
      category: 'chandra', strength: 0.75, participants: [...in2, ...in12],
      housesInvolved: [2, 12],
      explanation: explain('Planets (other than Sun/nodes) occupy both the 2nd and 12th from the Moon.',
        'Wealth, vehicles and generous nature; the Moon is well-supported on both sides.',
        [`2nd from Moon: ${in2.join(', ')}`, `12th from Moon: ${in12.join(', ')}`]),
    });
  } else if (in2.length > 0) {
    out.push({
      key: 'sunapha', name: { en: 'Sunapha Yoga', ta: 'சுனபா யோகம்' },
      category: 'chandra', strength: 0.6, participants: in2, housesInvolved: [2],
      explanation: explain('Planet(s) other than the Sun occupy the 2nd from the Moon.',
        'Self-earned wealth and intelligence.', [`2nd from Moon: ${in2.join(', ')}`]),
    });
  } else if (in12.length > 0) {
    out.push({
      key: 'anapha', name: { en: 'Anapha Yoga', ta: 'அனபா யோகம்' },
      category: 'chandra', strength: 0.6, participants: in12, housesInvolved: [12],
      explanation: explain('Planet(s) other than the Sun occupy the 12th from the Moon.',
        'Good health, character and renown.', [`12th from Moon: ${in12.join(', ')}`]),
    });
  }
  return out;
}

const MAHAPURUSHA: { graha: GrahaId; key: string; name: LocalizedName }[] = [
  { graha: 'mars',    key: 'ruchaka', name: { en: 'Ruchaka Yoga (Pancha Mahapurusha)', ta: 'ருசக யோகம்' } },
  { graha: 'mercury', key: 'bhadra',  name: { en: 'Bhadra Yoga (Pancha Mahapurusha)',  ta: 'பத்ர யோகம்' } },
  { graha: 'jupiter', key: 'hamsa',   name: { en: 'Hamsa Yoga (Pancha Mahapurusha)',   ta: 'ஹம்ச யோகம்' } },
  { graha: 'venus',   key: 'malavya', name: { en: 'Malavya Yoga (Pancha Mahapurusha)', ta: 'மாளவ்ய யோகம்' } },
  { graha: 'saturn',  key: 'sasa',    name: { en: 'Sasa Yoga (Pancha Mahapurusha)',    ta: 'சச யோகம்' } },
];

function panchaMahapurusha(ctx: Ctx): YogaResult[] {
  const out: YogaResult[] = [];
  for (const { graha, key, name } of MAHAPURUSHA) {
    const p = ctx.byId.get(graha);
    if (!p) continue;
    const house = ctx.houseOf(graha);
    if (!KENDRA.includes(house)) continue;
    const dignity = ctx.dignityOf(graha);
    const qualifies = dignity === 'exalted' || dignity === 'own' || dignity === 'moolatrikona';
    if (!qualifies) continue;
    out.push({
      key, name, category: 'mahapurusha',
      strength: dignity === 'exalted' ? 0.95 : 0.8,
      participants: [graha], housesInvolved: [house],
      explanation: explain(
        `${PLANET_NAMES[graha].en} is ${dignity} in ${RASIS[p.rasi].name.en}, a kendra (house ${house}) from lagna.`,
        'One of the five "great person" yogas: marks an outstanding personality in the planet\'s domain '
        + '(Mars: valour; Mercury: intellect; Jupiter: wisdom; Venus: refinement; Saturn: authority).',
        [`dignity: ${dignity}`, `house: ${house}`],
      ),
    });
  }
  return out;
}

function rajaYogas(ctx: Ctx): YogaResult[] {
  const kendraLords = new Set(KENDRA.map((h) => ctx.lordOf(h)));
  const trikonaLords = new Set(TRIKONA.map((h) => ctx.lordOf(h)));
  const out: YogaResult[] = [];
  const seen = new Set<string>();
  for (const k of kendraLords) {
    for (const t of trikonaLords) {
      if (k === t) continue; // yogakaraka handled by houses module
      const pk = ctx.byId.get(k);
      const pt = ctx.byId.get(t);
      if (!pk || !pt) continue;
      const rel = associated(pk, pt)
        ?? (OWN_SIGNS[k].includes(pt.rasi) && OWN_SIGNS[t].includes(pk.rasi) ? 'exchange' : null);
      if (!rel) continue;
      const id = [k, t].sort().join('-');
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({
        key: `raja_${id}`,
        name: { en: 'Raja Yoga', ta: 'ராஜ யோகம்' },
        category: 'raja',
        strength: Math.max(0.2, Math.min(1, 0.65 + dignityBoost(ctx, k) / 2 + dignityBoost(ctx, t) / 2)),
        participants: [k, t],
        housesInvolved: [ctx.houseOf(k), ctx.houseOf(t)],
        explanation: explain(
          `${PLANET_NAMES[k].en} (kendra lord) and ${PLANET_NAMES[t].en} (trikona lord) form ${rel}.`,
          'Union of angular and trinal lordships — status, authority and rise in life during their periods.',
          [`kendra lord of ${KENDRA.filter((h) => ctx.lordOf(h) === k).join(',')}`,
            `trikona lord of ${TRIKONA.filter((h) => ctx.lordOf(h) === t).join(',')}`,
            `association: ${rel}`],
        ),
      });
    }
  }
  return out;
}

function dhanaYogas(ctx: Ctx): YogaResult[] {
  const wealthLords = [ctx.lordOf(2), ctx.lordOf(11)];
  const luckLords = [ctx.lordOf(1), ctx.lordOf(5), ctx.lordOf(9)];
  const out: YogaResult[] = [];
  const seen = new Set<string>();
  for (const w of wealthLords) {
    for (const l of luckLords) {
      if (w === l) continue;
      const pw = ctx.byId.get(w);
      const pl = ctx.byId.get(l);
      if (!pw || !pl) continue;
      const rel = associated(pw, pl);
      if (!rel) continue;
      const id = [w, l].sort().join('-');
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({
        key: `dhana_${id}`,
        name: { en: 'Dhana Yoga', ta: 'தன யோகம்' },
        category: 'dhana',
        strength: Math.max(0.2, Math.min(1, 0.6 + dignityBoost(ctx, w) / 2 + dignityBoost(ctx, l) / 2)),
        participants: [w, l],
        housesInvolved: [ctx.houseOf(w), ctx.houseOf(l)],
        explanation: explain(
          `${PLANET_NAMES[w].en} (lord of wealth house 2/11) and ${PLANET_NAMES[l].en} (lord of 1/5/9) form ${rel}.`,
          'Links the wealth houses with the fortune houses — earning capacity and accumulation.',
          [`association: ${rel}`],
        ),
      });
    }
  }
  return out;
}

function vipareetaRaja(ctx: Ctx): YogaResult[] {
  const sub: Record<number, { key: string; en: string }> = {
    6: { key: 'harsha', en: 'Harsha' }, 8: { key: 'sarala', en: 'Sarala' }, 12: { key: 'vimala', en: 'Vimala' },
  };
  const out: YogaResult[] = [];
  for (const h of [6, 8, 12]) {
    const lord = ctx.lordOf(h);
    const p = ctx.byId.get(lord);
    if (!p) continue;
    const placed = ctx.houseOf(lord);
    if (![6, 8, 12].includes(placed)) continue;
    out.push({
      key: `vipareeta_${sub[h].key}`,
      name: { en: `Vipareeta Raja Yoga (${sub[h].en})`, ta: 'விபரீத ராஜ யோகம்' },
      category: 'raja',
      strength: placed !== h ? 0.7 : 0.55,
      participants: [lord],
      housesInvolved: [h, placed],
      explanation: explain(
        `Lord of the ${h}th (${PLANET_NAMES[lord].en}) is placed in the ${placed}th — a dusthana lord in a dusthana.`,
        'Gains through adversity: obstacles collapse on themselves; sudden rises after difficulty.',
        [`${sub[h].en}: ${h}th lord in ${placed}th`],
      ),
    });
  }
  return out;
}

function neechaBhanga(ctx: Ctx): YogaResult[] {
  const out: YogaResult[] = [];
  for (const g of GRAHAS) {
    const p = ctx.byId.get(g);
    if (!p) continue;
    if (ctx.dignityOf(g) !== 'debilitated') continue;
    const reasons: string[] = [];
    const dispositor = RASIS[p.rasi].lord;
    const dp = ctx.byId.get(dispositor);
    if (dp) {
      const fromLagna = houseCountBetween(ctx.lagnaRasi, dp.rasi);
      const fromMoon = houseCountBetween(ctx.moon.rasi, dp.rasi);
      if (KENDRA.includes(fromLagna) || KENDRA.includes(fromMoon)) {
        reasons.push(`dispositor ${dispositor} in a kendra from lagna/Moon`);
      }
      if (OWN_SIGNS[g].includes(dp.rasi) && OWN_SIGNS[dispositor].includes(p.rasi)) {
        reasons.push(`exchange between ${g} and its dispositor ${dispositor}`);
      }
    }
    const exaltedHere = (Object.keys(EXALTATION) as GrahaId[])
      .find((o) => EXALTATION[o]!.rasi === p.rasi && o !== g);
    if (exaltedHere) {
      const op = ctx.byId.get(exaltedHere);
      if (op) {
        const fromLagna = houseCountBetween(ctx.lagnaRasi, op.rasi);
        const fromMoon = houseCountBetween(ctx.moon.rasi, op.rasi);
        if (KENDRA.includes(fromLagna) || KENDRA.includes(fromMoon)) {
          reasons.push(`${exaltedHere} (exalted in this sign) is in a kendra from lagna/Moon`);
        }
      }
    }
    if (reasons.length === 0) continue;
    out.push({
      key: `neecha_bhanga_${g}`,
      name: { en: 'Neecha Bhanga Raja Yoga', ta: 'நீச பங்க ராஜ யோகம்' },
      category: 'raja', strength: Math.min(1, 0.5 + 0.15 * reasons.length),
      participants: [g],
      housesInvolved: [ctx.houseOf(g)],
      explanation: explain(
        `${PLANET_NAMES[g].en} is debilitated in ${RASIS[p.rasi].name.en}, but cancellation applies: ${reasons.join('; ')}.`,
        'The debility is cancelled and reverses into strength — struggle early, distinction later.',
        reasons,
      ),
    });
  }
  return out;
}

function parivartana(ctx: Ctx): YogaResult[] {
  const out: YogaResult[] = [];
  const seen = new Set<string>();
  for (const a of GRAHAS) {
    for (const b of GRAHAS) {
      if (a >= b) continue;
      const pa = ctx.byId.get(a);
      const pb = ctx.byId.get(b);
      if (!pa || !pb) continue;
      if (!(OWN_SIGNS[a].includes(pb.rasi) && OWN_SIGNS[b].includes(pa.rasi))) continue;
      const id = [a, b].sort().join('-');
      if (seen.has(id)) continue;
      seen.add(id);
      const ha = ctx.houseOf(a);
      const hb = ctx.houseOf(b);
      const dusthana = [6, 8, 12];
      const kind = (dusthana.includes(ha) || dusthana.includes(hb)) ? 'Dainya'
        : (ha === 3 || hb === 3) ? 'Khala' : 'Maha';
      out.push({
        key: `parivartana_${id}`,
        name: { en: `${kind} Parivartana Yoga`, ta: 'பரிவர்த்தனை யோகம்' },
        category: 'parivartana',
        strength: kind === 'Maha' ? 0.8 : kind === 'Khala' ? 0.45 : 0.3,
        participants: [a, b],
        housesInvolved: [ha, hb],
        explanation: explain(
          `${PLANET_NAMES[a].en} occupies ${PLANET_NAMES[b].en}'s sign and vice versa (mutual exchange).`,
          kind === 'Maha'
            ? 'A powerful supportive exchange: the two houses feed each other\'s significations.'
            : kind === 'Khala'
              ? 'Mixed exchange involving the 3rd house: results fluctuate.'
              : 'Exchange involving a dusthana: gains follow initial difficulty.',
          [`houses ${ha} <-> ${hb}`, `type: ${kind}`],
        ),
      });
    }
  }
  return out;
}

function lakshmi(ctx: Ctx): YogaResult | null {
  const ninthLord = ctx.lordOf(9);
  const p = ctx.byId.get(ninthLord);
  const venus = ctx.byId.get('venus');
  if (!p || !venus) return null;
  const house = ctx.houseOf(ninthLord);
  const dign = ctx.dignityOf(ninthLord);
  const venusDign = ctx.dignityOf('venus');
  const ok = [...KENDRA, ...TRIKONA].includes(house)
    && ['own', 'exalted', 'moolatrikona'].includes(dign)
    && ['own', 'exalted', 'moolatrikona'].includes(venusDign);
  if (!ok) return null;
  return {
    key: 'lakshmi',
    name: { en: 'Lakshmi Yoga', ta: 'லட்சுமி யோகம்' },
    category: 'dhana', strength: 0.85,
    participants: [ninthLord, 'venus'],
    housesInvolved: [house, ctx.houseOf('venus')],
    explanation: explain(
      `9th lord ${PLANET_NAMES[ninthLord].en} is ${dign} in house ${house} (kendra/trikona) and Venus is ${venusDign}.`,
      'Fortune and graceful wealth; blessings of Lakshmi — prosperity with dignity.',
      [`9th lord dignity: ${dign}`, `Venus dignity: ${venusDign}`],
    ),
  };
}

function saraswati(ctx: Ctx): YogaResult | null {
  const trio: GrahaId[] = ['jupiter', 'venus', 'mercury'];
  const allowed = [...KENDRA, ...TRIKONA, 2];
  for (const g of trio) {
    if (!ctx.byId.get(g)) return null;
    if (!allowed.includes(ctx.houseOf(g))) return null;
  }
  const jd = ctx.dignityOf('jupiter');
  if (!['own', 'exalted', 'moolatrikona', 'great_friend', 'friend'].includes(jd)) return null;
  return {
    key: 'saraswati',
    name: { en: 'Saraswati Yoga', ta: 'சரஸ்வதி யோகம்' },
    category: 'other', strength: 0.85,
    participants: trio,
    housesInvolved: trio.map((g) => ctx.houseOf(g)),
    explanation: explain(
      `Jupiter, Venus and Mercury each occupy a kendra, trikona or the 2nd (houses ${trio.map((g) => ctx.houseOf(g)).join(', ')}), with Jupiter ${jd}.`,
      'Learning, eloquence, arts and scholarship — the blessing of Saraswati.',
      trio.map((g) => `${g} in house ${ctx.houseOf(g)}`),
    ),
  };
}

function amala(ctx: Ctx): YogaResult | null {
  const tenthFromLagna = (ctx.lagnaRasi + 9) % 12;
  const tenthFromMoon = (ctx.moon.rasi + 9) % 12;
  for (const [basis, rasi] of [['lagna', tenthFromLagna], ['Moon', tenthFromMoon]] as const) {
    const there = GRAHAS.filter((g) => ctx.byId.get(g)?.rasi === rasi);
    if (there.length > 0 && there.every((g) => ctx.benefics.has(g))) {
      return {
        key: 'amala',
        name: { en: 'Amala Yoga', ta: 'அமல யோகம்' },
        category: 'other', strength: 0.7,
        participants: there,
        housesInvolved: [10],
        explanation: explain(
          `Only natural benefic(s) ${there.join(', ')} occupy the 10th from ${basis}.`,
          'Spotless reputation and ethical career; lasting fame.',
          [`10th from ${basis}: ${there.join(', ')}`],
        ),
      };
    }
  }
  return null;
}

function solarYogas(ctx: Ctx): YogaResult[] {
  const second = (ctx.sun.rasi + 1) % 12;
  const twelfth = (ctx.sun.rasi + 11) % 12;
  const occupiers = (rasi: number) => GRAHAS.filter((g) => {
    const p = ctx.byId.get(g);
    return p && p.rasi === rasi && !['sun', 'moon', 'rahu', 'ketu'].includes(g);
  });
  const in2 = occupiers(second);
  const in12 = occupiers(twelfth);
  const out: YogaResult[] = [];
  const mk = (key: string, en: string, ta: string, parts: GrahaId[], desc: string): YogaResult => ({
    key, name: { en, ta }, category: 'solar', strength: 0.55, participants: parts,
    housesInvolved: [ctx.houseOf('sun')],
    explanation: explain(desc, 'Confers personal magnetism, balanced speech and steady fortunes.',
      parts.map((g) => `${g} adjacent to Sun`)),
  });
  if (in2.length > 0 && in12.length > 0) out.push(mk('ubhayachari', 'Ubhayachari Yoga', 'உபயசாரி யோகம்', [...in2, ...in12], 'Planets (excluding Moon/nodes) flank the Sun on both sides (2nd and 12th).'));
  else if (in2.length > 0) out.push(mk('vesi', 'Vesi Yoga', 'வேசி யோகம்', in2, 'Planet(s) other than the Moon occupy the 2nd from the Sun.'));
  else if (in12.length > 0) out.push(mk('vasi', 'Vasi Yoga', 'வாசி யோகம்', in12, 'Planet(s) other than the Moon occupy the 12th from the Sun.'));
  return out;
}

function kartari(ctx: Ctx): YogaResult[] {
  const second = (ctx.lagnaRasi + 1) % 12;
  const twelfth = (ctx.lagnaRasi + 11) % 12;
  const at = (rasi: number) => GRAHAS.filter((g) => {
    const p = ctx.byId.get(g);
    return p && p.rasi === rasi && g !== 'rahu' && g !== 'ketu';
  });
  const in2 = at(second);
  const in12 = at(twelfth);
  if (in2.length === 0 || in12.length === 0) return [];
  const allBenefic = [...in2, ...in12].every((g) => ctx.benefics.has(g));
  const allMalefic = [...in2, ...in12].every((g) => ctx.malefics.has(g));
  if (allBenefic) {
    return [{
      key: 'shubha_kartari', name: { en: 'Shubha Kartari Yoga', ta: 'சுப கர்த்தரி யோகம்' },
      category: 'other', strength: 0.65, participants: [...in2, ...in12], housesInvolved: [1, 2, 12],
      explanation: explain('Natural benefics occupy both the 2nd and the 12th from lagna, "scissoring" it protectively.',
        'The ascendant is shielded by benefics: health, support and smooth progress.',
        [`2nd: ${in2.join(', ')}`, `12th: ${in12.join(', ')}`]),
    }];
  }
  if (allMalefic) {
    return [{
      key: 'papa_kartari', name: { en: 'Papa Kartari Yoga', ta: 'பாப கர்த்தரி யோகம்' },
      category: 'other', strength: 0.65, participants: [...in2, ...in12], housesInvolved: [1, 2, 12],
      explanation: explain('Natural malefics hem the lagna from the 2nd and the 12th.',
        'The ascendant is squeezed by malefics: obstacles and health strain unless the lagna lord is strong.',
        [`2nd: ${in2.join(', ')}`, `12th: ${in12.join(', ')}`]),
    }];
  }
  return [];
}

function vargottamaLagna(ctx: Ctx): YogaResult | null {
  const d1 = ctx.chart.ascendant.rasi;
  const d9 = navamsaRasiFromQuality(ctx.chart.ascendant.siderealLongitude);
  if (d1 !== d9) return null;
  return {
    key: 'vargottama_lagna',
    name: { en: 'Vargottama Lagna', ta: 'வர்கோத்தம லக்னம்' },
    category: 'other', strength: 0.7,
    participants: [],
    housesInvolved: [1],
    explanation: explain(
      `The ascendant occupies ${RASIS[d1].name.en} in both D1 and D9.`,
      'A stable, self-consistent personality; the lagna\'s promises hold firmly.',
      [`lagna ${RASIS[d1].name.en} in rasi and navamsa`],
    ),
  };
}

// --------------------------------------------------------------------------
// main
// --------------------------------------------------------------------------

/** Detect all implemented classical yogas present in the chart. */
export function detectYogas(chart: RasiChart): YogaResult[] {
  const ctx = makeCtx(chart);
  const results: (YogaResult | null)[] = [
    gajakesari(ctx),
    budhaAditya(ctx),
    chandraMangala(ctx),
    adhi(ctx),
    ...sunaphaAnapha(ctx),
    ...panchaMahapurusha(ctx),
    ...rajaYogas(ctx),
    ...dhanaYogas(ctx),
    ...vipareetaRaja(ctx),
    ...neechaBhanga(ctx),
    ...parivartana(ctx),
    lakshmi(ctx),
    saraswati(ctx),
    amala(ctx),
    ...solarYogas(ctx),
    ...kartari(ctx),
    vargottamaLagna(ctx),
  ];
  return results
    .filter((r): r is YogaResult => r !== null)
    .sort((a, b) => b.strength - a.strength);
}
