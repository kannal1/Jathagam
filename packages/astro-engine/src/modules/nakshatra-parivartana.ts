/**
 * நட்சத்திர சார பரிவர்த்தனை — Nakshatra (star-level) Parivartana.
 *
 * Two grahas exchange at the STAR level when each occupies a nakshatra ruled
 * by the other (A sits in B's star while B sits in A's star). Subtler than the
 * sign exchange: it binds the two planets' significations so that each one's
 * dasa/bhukti also delivers the other's results.
 *
 * Kind classification mirrors the sign parivartana convention using the
 * whole-sign houses the two planets occupy from lagna:
 *   either in 6/8/12 -> Dainya (difficulty first, gains after),
 *   either in 3      -> Khala  (fluctuating),
 *   otherwise        -> Maha   (mutually strengthening).
 */
import { GRAHAS, PLANET_NAMES, houseCountBetween } from '../core/constants.js';
import { NAKSHATRAS } from '../core/nakshatra-data.js';
import type {
  Explanation, GrahaId, LocalizedName, PlanetPosition, RasiChart,
} from '../core/types.js';

export interface NakshatraParivartanaResult {
  key: string;
  name: LocalizedName;
  planets: [GrahaId, GrahaId];
  /** Each planet's occupied nakshatra (whose lord is the other planet). */
  stars: {
    planet: GrahaId;
    nakshatra: number;
    nakshatraName: LocalizedName;
    starLord: GrahaId;
  }[];
  /** Whole-sign houses (from lagna) the two planets occupy. */
  housesInvolved: number[];
  kind: 'Maha' | 'Khala' | 'Dainya';
  strength: number;
  effect: LocalizedName;
  explanation: Explanation;
}

const KIND_STRENGTH: Record<NakshatraParivartanaResult['kind'], number> = {
  Maha: 0.8, Khala: 0.55, Dainya: 0.45,
};

const KIND_EFFECT: Record<NakshatraParivartanaResult['kind'], LocalizedName> = {
  Maha: {
    en: 'A deep star-level bond: each planet\'s periods also deliver the other\'s results — mutually strengthening.',
    ta: 'ஆழமான நட்சத்திர அளவிலான பிணைப்பு: ஒருவரின் திசை/புத்தியில் மற்றவரின் பலன்களும் இணைந்து வலுவாக வழங்கப்படும்.',
  },
  Khala: {
    en: 'Star-level exchange with a 3rd-house flavour: the linked results fluctuate before settling positive.',
    ta: 'நட்சத்திர பரிமாற்றம் (3ஆம் வீடு தொடர்பு): இணைந்த பலன்கள் ஏற்ற இறக்கத்துடன் பின் நன்மையில் நிலைபெறும்.',
  },
  Dainya: {
    en: 'Star-level exchange through a dusthana: linked results come after initial difficulty; persistence pays.',
    ta: 'துஸ்தான வீடு வழி நட்சத்திர பரிமாற்றம்: இணைந்த பலன்கள் முதலில் சிரமத்துடன், பின் விடாமுயற்சியால் கிடைக்கும்.',
  },
};

/** Detect all star-level exchanges among the nine grahas. */
export function detectNakshatraParivartana(chart: RasiChart): NakshatraParivartanaResult[] {
  const byId = new Map<GrahaId, PlanetPosition>();
  for (const p of chart.planets) {
    if (GRAHAS.includes(p.id as GrahaId)) byId.set(p.id as GrahaId, p);
  }
  const lagna = chart.ascendant.rasi;
  const out: NakshatraParivartanaResult[] = [];

  for (let i = 0; i < GRAHAS.length; i++) {
    for (let j = i + 1; j < GRAHAS.length; j++) {
      const a = byId.get(GRAHAS[i]);
      const b = byId.get(GRAHAS[j]);
      if (!a || !b) continue;
      // A in B's star AND B in A's star.
      if (a.nakshatra.lord !== b.id || b.nakshatra.lord !== a.id) continue;

      const houseA = houseCountBetween(lagna, a.rasi);
      const houseB = houseCountBetween(lagna, b.rasi);
      const kind: NakshatraParivartanaResult['kind'] =
        [houseA, houseB].some((n) => [6, 8, 12].includes(n)) ? 'Dainya'
          : [houseA, houseB].includes(3) ? 'Khala' : 'Maha';

      const nameEnA = PLANET_NAMES[a.id as GrahaId].en.split(' ')[0];
      const nameEnB = PLANET_NAMES[b.id as GrahaId].en.split(' ')[0];
      out.push({
        key: `nak_parivartana_${[a.id, b.id].sort().join('-')}`,
        name: {
          en: `Nakshatra Saara Parivartana (${nameEnA}–${nameEnB}, ${kind})`,
          ta: `நட்சத்திர சார பரிவர்த்தனை (${PLANET_NAMES[a.id as GrahaId].ta}–${PLANET_NAMES[b.id as GrahaId].ta})`,
        },
        planets: [a.id as GrahaId, b.id as GrahaId],
        stars: [
          { planet: a.id as GrahaId, nakshatra: a.nakshatra.index, nakshatraName: NAKSHATRAS[a.nakshatra.index].name, starLord: a.nakshatra.lord },
          { planet: b.id as GrahaId, nakshatra: b.nakshatra.index, nakshatraName: NAKSHATRAS[b.nakshatra.index].name, starLord: b.nakshatra.lord },
        ],
        housesInvolved: [houseA, houseB],
        kind,
        strength: KIND_STRENGTH[kind],
        effect: KIND_EFFECT[kind],
        explanation: {
          method: `${nameEnA} occupies ${NAKSHATRAS[a.nakshatra.index].name.en} (lord ${nameEnB}) while `
            + `${nameEnB} occupies ${NAKSHATRAS[b.nakshatra.index].name.en} (lord ${nameEnA}) — a mutual `
            + `star-lord exchange. Kind by occupied houses ${houseA} & ${houseB}: dusthana -> Dainya, `
            + '3rd -> Khala, else Maha.',
          meaning: KIND_EFFECT[kind].en,
          factors: [
            `${a.id} in ${NAKSHATRAS[a.nakshatra.index].name.en} (star lord ${b.id})`,
            `${b.id} in ${NAKSHATRAS[b.nakshatra.index].name.en} (star lord ${a.id})`,
            `houses occupied: ${houseA} & ${houseB} -> ${kind}`,
          ],
          confidence: 0.85,
        },
      });
    }
  }
  return out;
}
