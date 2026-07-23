/**
 * Shared scoring machinery: turns computed chart structures (house strengths,
 * lord dignities, karaka strengths, yogas, doshas, vargas) into weighted,
 * cited factors per life domain.
 */
import {
  FullHoroscope, GRAHA_DRISHTI, PLANET_NAMES, RASIS, detectSamyoga, houseCountBetween,
} from '@jothidam/astro-engine';
import type { GrahaId } from '@jothidam/astro-engine';
import type { Domain, Factor, Polarity, TimingWindow } from './types.js';

/** Domain model: primary houses, karakas, supportive/adverse yoga categories. */
export interface DomainConfig {
  houses: number[];
  karakas: GrahaId[];
  /** varga refined for this domain. */
  varga?: 'D9' | 'D10' | 'D7' | 'D2' | 'D24';
  /** dosha keys that specifically strike this domain. */
  doshaKeys: string[];
  /** yoga keys/categories that specifically help. */
  yogaKeys: string[];
  yogaCategories: string[];
}

export const DOMAIN_CONFIG: Record<Exclude<Domain, 'general'>, DomainConfig> = {
  career: {
    houses: [10, 6, 11, 1],
    karakas: ['saturn', 'sun', 'mercury'],
    varga: 'D10',
    doshaKeys: [],
    yogaKeys: ['amala', 'sasa', 'ruchaka', 'bhadra'],
    yogaCategories: ['raja', 'mahapurusha'],
  },
  marriage: {
    houses: [7, 2, 12],
    karakas: ['venus', 'jupiter'],
    varga: 'D9',
    doshaKeys: ['chevvai', 'naga', 'kalasarpa'],
    yogaKeys: ['malavya'],
    yogaCategories: [],
  },
  health: {
    houses: [1, 6, 8],
    karakas: ['sun', 'moon'],
    doshaKeys: ['surya_grahan', 'chandra_grahan', 'angarak', 'sade_sati_birth'],
    yogaKeys: ['hamsa', 'shubha_kartari'],
    yogaCategories: [],
  },
  education: {
    houses: [4, 5, 2],
    karakas: ['mercury', 'jupiter'],
    varga: 'D24',
    doshaKeys: ['guru_chandala'],
    yogaKeys: ['saraswati', 'budha_aditya', 'bhadra', 'hamsa'],
    yogaCategories: [],
  },
  wealth: {
    houses: [2, 11, 9],
    karakas: ['jupiter', 'venus'],
    varga: 'D2',
    doshaKeys: ['kemadruma'],
    yogaKeys: ['lakshmi', 'gajakesari', 'chandra_mangala'],
    yogaCategories: ['dhana'],
  },
  children: {
    houses: [5, 9],
    karakas: ['jupiter'],
    varga: 'D7',
    doshaKeys: ['naga', 'pitru', 'kalasarpa'],
    yogaKeys: [],
    yogaCategories: [],
  },
  foreign: {
    houses: [12, 9, 3],
    karakas: ['rahu', 'moon'],
    doshaKeys: [],
    yogaKeys: [],
    yogaCategories: [],
  },
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** House (whole-sign) of a graha from lagna. */
export function houseOf(h: FullHoroscope, g: GrahaId): number {
  const p = h.chart.planets.find((x) => x.id === g)!;
  return houseCountBetween(h.chart.ascendant.rasi, p.rasi);
}

/** Lord of house n from lagna. */
export function lordOf(h: FullHoroscope, n: number): GrahaId {
  return RASIS[(h.chart.ascendant.rasi + n - 1) % 12].lord;
}

/** Does graha g aspect (graha drishti) the given house from lagna? */
export function aspectsHouse(h: FullHoroscope, g: GrahaId, house: number): boolean {
  const p = h.chart.planets.find((x) => x.id === g);
  if (!p) return false;
  const target = (h.chart.ascendant.rasi + house - 1) % 12;
  return (GRAHA_DRISHTI[g] ?? [7]).some((n) => (p.rasi + n - 1) % 12 === target);
}

/**
 * Build the factor list for a domain from every computed structure.
 * Weights are documented in-line; the sum is normalised by the caller.
 */
export function domainFactors(h: FullHoroscope, domain: Exclude<Domain, 'general'>): Factor[] {
  const cfg = DOMAIN_CONFIG[domain];
  const f: Factor[] = [];

  // 1. House strengths (primary house weighted heavier).
  cfg.houses.forEach((houseNo, i) => {
    const hs = h.houses.strengths[houseNo - 1].value;
    const weight = ((hs.score - 50) / 50) * (i === 0 ? 0.9 : 0.4);
    f.push({
      text: `House ${houseNo} strength ${hs.score}/100 (lord ${PLANET_NAMES[hs.lord].en})`,
      weight,
      source: `house ${houseNo}`,
    });
  });

  // 2. Primary house lord: dignity/strength + placement.
  const primaryLord = lordOf(h, cfg.houses[0]);
  const lordRep = h.strengths[primaryLord]?.value;
  if (lordRep) {
    f.push({
      text: `${cfg.houses[0]}th lord ${PLANET_NAMES[primaryLord].en} is ${lordRep.dignity.dignity} `
        + `(strength ${Math.round(lordRep.score)}/100)${lordRep.combustion.combust ? ', combust' : ''}`,
      weight: ((lordRep.score - 50) / 50) * 0.8,
      source: `lord of ${cfg.houses[0]}`,
    });
    const lordHouse = houseOf(h, primaryLord);
    if ([6, 8, 12].includes(lordHouse) && !([6, 8, 12].includes(cfg.houses[0]))) {
      f.push({
        text: `${cfg.houses[0]}th lord placed in dusthana house ${lordHouse}`,
        weight: -0.35,
        source: `lord of ${cfg.houses[0]}`,
      });
    } else if ([1, 4, 7, 10, 5, 9].includes(lordHouse)) {
      f.push({
        text: `${cfg.houses[0]}th lord well placed in house ${lordHouse} (kendra/trikona)`,
        weight: 0.3,
        source: `lord of ${cfg.houses[0]}`,
      });
    }
  }

  // 3. Karakas.
  for (const k of cfg.karakas) {
    const rep = h.strengths[k]?.value;
    if (!rep) continue;
    f.push({
      text: `Karaka ${PLANET_NAMES[k].en}: ${rep.dignity.dignity}, strength ${Math.round(rep.score)}/100`,
      weight: ((rep.score - 50) / 50) * 0.5,
      source: `karaka ${k}`,
    });
  }

  // 4. Benefic/malefic occupation & aspect of the primary house.
  const primaryRasi = (h.chart.ascendant.rasi + cfg.houses[0] - 1) % 12;
  for (const id of h.chart.occupants[primaryRasi] ?? []) {
    const rep = h.strengths[id as GrahaId]?.value;
    if (!rep) continue;
    f.push({
      text: `${PLANET_NAMES[id].en} occupies house ${cfg.houses[0]} (${rep.benefic ? 'benefic' : 'malefic'} for the chart)`,
      weight: rep.benefic ? 0.25 : -0.2,
      source: `occupant of ${cfg.houses[0]}`,
    });
  }
  if (aspectsHouse(h, 'jupiter', cfg.houses[0])) {
    f.push({ text: `Jupiter aspects house ${cfg.houses[0]}`, weight: 0.25, source: 'aspect' });
  }
  if (aspectsHouse(h, 'saturn', cfg.houses[0]) && domain !== 'career') {
    f.push({ text: `Saturn aspects house ${cfg.houses[0]} (delay/discipline)`, weight: -0.15, source: 'aspect' });
  }

  // 5. Yogas.
  for (const y of h.yogas) {
    if (cfg.yogaKeys.some((k) => y.key === k || y.key.startsWith(k)) || cfg.yogaCategories.includes(y.category)) {
      f.push({
        text: `${y.name.en} present (strength ${(y.strength * 100).toFixed(0)}%)`,
        weight: 0.35 * y.strength,
        source: `yoga ${y.key}`,
      });
    }
  }

  // 6. Doshas.
  for (const d of h.doshas) {
    if (!d.present) continue;
    if (cfg.doshaKeys.includes(d.key)) {
      f.push({
        text: `${d.name.en}${d.cancelled ? ' (largely cancelled)' : ''} — severity ${(d.severity * 100).toFixed(0)}%`,
        weight: -0.45 * d.severity,
        source: `dosha ${d.key}`,
      });
    }
  }

  // 5b. Parivartana (mutual sign exchange): when the exchange touches this
  // domain's houses or karakas, Maha lifts it strongly, Khala mildly with
  // fluctuation, Dainya (dusthana exchange) drags it early on.
  for (const y of h.yogas) {
    if (!y.key.startsWith('parivartana_')) continue;
    const touches = y.participants.some((p) => cfg.karakas.includes(p))
      || y.housesInvolved.some((hn) => cfg.houses.includes(hn));
    if (!touches) continue;
    const kind = ['Maha', 'Khala', 'Dainya'].find((k) => y.name.en.startsWith(k)) ?? 'Maha';
    const weight = kind === 'Maha' ? 0.3 * y.strength : kind === 'Khala' ? 0.08 : -0.12;
    f.push({
      text: `${y.name.en} (houses ${y.housesInvolved.join(' ↔ ')}, ${y.participants.join(' & ')}) touches this domain`,
      weight,
      source: `yoga ${y.key}`,
    });
  }

  // 5c. Nakshatra Saara Parivartana (star-level exchange): milder than the
  // sign exchange, same touch test (karakas or houses occupied).
  for (const r of h.nakshatraParivartana ?? []) {
    const touches = r.planets.some((p) => cfg.karakas.includes(p))
      || r.housesInvolved.some((hn) => cfg.houses.includes(hn));
    if (!touches) continue;
    const weight = r.kind === 'Maha' ? 0.2 * r.strength : r.kind === 'Khala' ? 0.05 : -0.08;
    f.push({
      text: `${r.name.en} — ${r.stars.map((s) => `${s.planet} in ${s.nakshatraName.en}`).join(', ')}`,
      weight,
      source: `nakshatra-parivartana ${r.key}`,
    });
  }

  // 6b. Samyoga (இணைவு/பார்வை) rules: a fired bad pair involving a domain
  // karaka drags the domain; Sani-Chandra and Sevvai-Budha always press on
  // health; a fired pure-group yoga lifts every domain (auspicious native).
  const samyoga = h.samyoga ?? detectSamyoga(h.chart);
  for (const r of samyoga) {
    if (!r.present) continue;
    if (r.polarity === 'bad') {
      const touchesKaraka = r.participants.some((p) => cfg.karakas.includes(p));
      const healthRule = domain === 'health'
        && (r.key === 'sani_chandra_dosha' || r.key === 'sevvai_budha_dosha');
      if (touchesKaraka || healthRule) {
        f.push({
          text: `${r.name.en} in the chart — ${r.effect.en}`,
          weight: -0.3 * r.strength,
          source: `samyoga ${r.key}`,
        });
      }
    } else {
      f.push({
        text: `${r.name.en} holds (${r.participants.join(', ')}) — auspicious native`,
        weight: 0.2 * r.strength,
        source: `samyoga ${r.key}`,
      });
    }
  }

  // 7. Varga refinement: domain varga lagna/lord condition.
  if (cfg.varga) {
    const varga = h.vargas.value.charts[cfg.varga];
    const karaka = cfg.karakas[0];
    const vplace = varga.planets[karaka];
    if (vplace) {
      const own = RASIS[vplace.rasi].lord === karaka;
      const exalt = h.strengths[karaka]?.value.dignity.dignity === 'exalted';
      if (own || exalt) {
        f.push({
          text: `${PLANET_NAMES[karaka].en} well placed in ${cfg.varga} (${RASIS[vplace.rasi].name.en})`,
          weight: 0.25,
          source: `varga ${cfg.varga}`,
        });
      }
    }
    // vargottama primary lord
    if (h.vargas.value.vargottama.some((v) => v.id === primaryLord)) {
      f.push({
        text: `${PLANET_NAMES[primaryLord].en} (${cfg.houses[0]}th lord) is vargottama`,
        weight: 0.2,
        source: 'vargottama',
      });
    }
  }

  return f;
}

/** Aggregate factors into a 0..100 score. */
export function scoreFromFactors(factors: Factor[]): number {
  const sum = factors.reduce((s, x) => s + x.weight, 0);
  // Squash: sum typically in [-3, +3].
  return Math.round(clamp01(0.5 + sum / 5) * 100);
}

export function polarityOf(score: number): Polarity {
  return score >= 62 ? 'favourable' : score >= 42 ? 'mixed' : 'challenging';
}

/**
 * Dasa-based timing: find periods (within [fromAge, toAge]) whose bhukti or
 * mahadasa lord activates the domain (is a domain house lord, karaka, or
 * occupies the primary house), score them, return the best windows.
 */
export function domainTiming(
  h: FullHoroscope,
  domain: Exclude<Domain, 'general'>,
  fromAge: number,
  toAge: number,
  limit = 6,
): TimingWindow[] {
  const cfg = DOMAIN_CONFIG[domain];
  const birth = h.time.utcDate.getTime();
  const YEAR = 365.25 * 86400000;
  const activators = new Set<GrahaId>();
  for (const houseNo of cfg.houses) activators.add(lordOf(h, houseNo));
  for (const k of cfg.karakas) activators.add(k);
  const primaryRasi = (h.chart.ascendant.rasi + cfg.houses[0] - 1) % 12;
  for (const occ of h.chart.occupants[primaryRasi] ?? []) activators.add(occ as GrahaId);

  const windows: TimingWindow[] = [];
  for (const maha of h.dasa.tree.mahadasas) {
    // Expand bhuktis lazily through the engine's own expansion.
    for (const bhukti of require_bhuktis(h, maha)) {
      const startAge = (bhukti.start.getTime() - birth) / YEAR;
      const endAge = (bhukti.end.getTime() - birth) / YEAR;
      if (endAge < fromAge || startAge > toAge) continue;
      let score = 0;
      const reasons: string[] = [];
      if (activators.has(maha.lord)) { score += 0.5; reasons.push(`mahadasa lord ${maha.lord} activates the domain`); }
      if (activators.has(bhukti.lord)) { score += 0.8; reasons.push(`bhukti lord ${bhukti.lord} activates the domain`); }
      const rep = h.strengths[bhukti.lord]?.value;
      if (rep) score += ((rep.score - 50) / 50) * 0.4;
      if (score <= 0.4) continue;
      windows.push({
        startIso: bhukti.start.toISOString(),
        endIso: bhukti.end.toISOString(),
        label: `${PLANET_NAMES[maha.lord].en} dasa / ${PLANET_NAMES[bhukti.lord].en} bhukti (age ${startAge.toFixed(1)}–${endAge.toFixed(1)})`,
        basis: reasons.join('; ') || 'period lord strength',
        score: Math.round(clamp01(score / 1.7) * 100),
      });
    }
  }
  return windows.sort((a, b) => b.score - a.score).slice(0, limit);
}

// Small indirection so scoring.ts does not import dasa functions statically
// in multiple places; kept local and typed.
import { bhuktisOf } from '@jothidam/astro-engine';
import type { DasaPeriod } from '@jothidam/astro-engine';
function require_bhuktis(_h: FullHoroscope, maha: DasaPeriod): DasaPeriod[] {
  return bhuktisOf(maha);
}
