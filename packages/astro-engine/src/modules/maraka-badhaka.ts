/**
 * Maraka (மாரகாதிபதி) and Badhaka (பாதகாதிபதி) analysis for all 12 bhavas.
 *
 * School implemented (Tamil tradition, quality-based):
 *  - The MARAKA sthanas depend on the lagna's quality:
 *      chara (movable) lagna  -> 2nd & 7th
 *      sthira (fixed) lagna   -> 3rd & 8th
 *      ubhaya (dual) lagna    -> 7th & 11th
 *    Their LORDS are the marakadhipatis; planets OCCUPYING those sthanas
 *    acquire secondary maraka power, strongest in their dasa/bhukti periods.
 *  - The BADHAKA sthana likewise follows the lagna's quality:
 *      chara -> 11th, sthira -> 9th, ubhaya -> 7th.
 *    Its lord is the badhakadhipati — the "obstructor" whose periods raise
 *    unexpected hindrances (and whose pariharam is traditionally sought).
 *  Note: for ubhaya lagnas the 7th lord is thus BOTH a marakadhipati and the
 *  badhakadhipati — a deliberate feature of this school.
 *
 *  NEUTRALIZATION (நிவர்த்தி) rule of the same school:
 *  "பாதக மாரகாதிபதிகள் நீசம் அடைவதோ அல்லது 6, 8, 12 இடங்களில் மறைவதோ
 *   ஜாதகனுக்கு நற்பலன்களையே தரும்" — a maraka/badhaka lord that is
 *  DEBILITATED (neecha) or PLACED in the 6th, 8th or 12th from lagna is
 *  neutralised and gives only GOOD results (vipareeta-style reversal).
 */
import {
  PLANET_NAMES, RASIS, GRAHAS, debilitationRasi, houseCountBetween,
} from '../core/constants.js';
import { BHAVA_NAMES } from './houses-data.js';
import type {
  Explanation, GrahaId, LocalizedName, PlanetId, RasiChart,
} from '../core/types.js';

/** Maraka sthanas by lagna quality. */
export const MARAKA_STHANAS_BY_QUALITY: Record<'chara' | 'sthira' | 'ubhaya', readonly number[]> = {
  chara: [2, 7],
  sthira: [3, 8],
  ubhaya: [7, 11],
};

/** Badhaka sthana by lagna quality. */
export const BADHAKA_STHANA: Record<'chara' | 'sthira' | 'ubhaya', number> = {
  chara: 11,
  sthira: 9,
  ubhaya: 7,
};

export const ROLE_NAMES = {
  marakaSthana:   { en: 'Maraka sthana',   ta: 'மாரக ஸ்தானம்' } as LocalizedName,
  marakaLord:     { en: 'Marakadhipati',   ta: 'மாரகாதிபதி' } as LocalizedName,
  badhakaSthana:  { en: 'Badhaka sthana',  ta: 'பாதக ஸ்தானம்' } as LocalizedName,
  badhakaLord:    { en: 'Badhakadhipati',  ta: 'பாதகாதிபதி' } as LocalizedName,
};

/** One row per bhava: its special roles and its lord's special roles. */
export interface BhavaRoleRow {
  house: number;
  bhavaName: LocalizedName;
  rasi: number;
  rasiName: LocalizedName;
  lord: GrahaId;
  lordName: LocalizedName;
  /** This house itself is a maraka sthana (2 or 7). */
  isMarakaSthana: boolean;
  /** This house is the badhaka sthana for this lagna. */
  isBadhakaSthana: boolean;
  /** This house's lord is a marakadhipati (rules 2 or 7). */
  lordIsMaraka: boolean;
  /** This house's lord is the badhakadhipati. */
  lordIsBadhaka: boolean;
  /** Grahas occupying this house (secondary maraka power when in 2/7). */
  occupants: PlanetId[];
  /** Occupants that acquire maraka association by sitting in 2/7. */
  marakaOccupants: GrahaId[];
}

/** A maraka/badhaka lord with its neutralization (நிவர்த்தி) status. */
export interface RoleLordStatus {
  planet: GrahaId;
  name: LocalizedName;
  /** Maraka sthanas it rules (for the badhaka lord: [badhakaSthana]). */
  rulesHouses: number[];
  /** House (1..12 from lagna) the lord actually occupies. */
  placedInHouse: number;
  /** In its debilitation (neecha) sign. */
  debilitated: boolean;
  /** Placed in the 6th, 8th or 12th from lagna ("மறைவு"). */
  inDusthana: boolean;
  /** debilitated OR inDusthana => the role reverses to giving good results. */
  neutralized: boolean;
  neutralizedReasons: string[];
}

export interface MarakaBadhakaReport {
  lagnaRasi: number;
  lagnaQuality: 'chara' | 'sthira' | 'ubhaya';
  /** By lagna quality: chara [2,7], sthira [3,8], ubhaya [7,11]. */
  marakaSthanas: number[];
  /** Lords of the maraka sthanas (deduplicated; a graha may rule both). */
  marakaLords: RoleLordStatus[];
  /** Grahas occupying the maraka sthanas (secondary marakas). */
  marakaOccupants: { planet: GrahaId; name: LocalizedName; house: number }[];
  badhakaSthana: number;
  badhakaLord: RoleLordStatus;
  badhakaOccupants: GrahaId[];
  /** Role flags for every one of the 12 bhavas. */
  perHouse: BhavaRoleRow[];
  explanation: Explanation;
}

const QUALITY_TA: Record<'chara' | 'sthira' | 'ubhaya', string> = {
  chara: 'சர ராசி', sthira: 'ஸ்திர ராசி', ubhaya: 'உபய ராசி',
};

/** Compute the maraka/badhaka report for a chart. */
export function marakaBadhaka(chart: RasiChart): MarakaBadhakaReport {
  const lagna = chart.ascendant.rasi;
  if (!Number.isInteger(lagna) || lagna < 0 || lagna > 11) {
    throw new RangeError(`invalid lagna rasi ${lagna}`);
  }
  const quality = RASIS[lagna].quality;
  const badhakaHouse = BADHAKA_STHANA[quality];
  const marakaSthanas = MARAKA_STHANAS_BY_QUALITY[quality];

  const lordOf = (houseNo: number): GrahaId => RASIS[(lagna + houseNo - 1) % 12].lord;
  const rasiOfHouse = (houseNo: number): number => (lagna + houseNo - 1) % 12;

  // Neutralization (நிவர்த்தி): the role lord debilitated OR placed in
  // 6/8/12 from lagna gives only good results.
  const lordStatus = (planet: GrahaId, rulesHouses: number[]): RoleLordStatus => {
    const pos = chart.planets.find((p) => p.id === planet);
    const placedInHouse = pos ? houseCountBetween(lagna, pos.rasi) : 0;
    const debilitated = pos ? pos.rasi === debilitationRasi(planet) : false;
    const inDusthana = [6, 8, 12].includes(placedInHouse);
    const neutralizedReasons: string[] = [];
    if (debilitated) neutralizedReasons.push(`debilitated (neecha) in ${pos ? RASIS[pos.rasi].name.en : '?'}`);
    if (inDusthana) neutralizedReasons.push(`placed in the ${placedInHouse}th house (dusthana) from lagna`);
    return {
      planet, name: PLANET_NAMES[planet], rulesHouses, placedInHouse,
      debilitated, inDusthana,
      neutralized: debilitated || inDusthana,
      neutralizedReasons,
    };
  };

  // Maraka lords: lords of the quality's maraka sthanas, merged when the same
  // graha rules both.
  const marakaLordMap = new Map<GrahaId, number[]>();
  for (const houseNo of marakaSthanas) {
    const lord = lordOf(houseNo);
    marakaLordMap.set(lord, [...(marakaLordMap.get(lord) ?? []), houseNo]);
  }
  const marakaLords = [...marakaLordMap.entries()].map(([planet, rulesHouses]) =>
    lordStatus(planet, rulesHouses));

  // Secondary marakas: classical grahas occupying the maraka sthanas.
  const marakaOccupants: MarakaBadhakaReport['marakaOccupants'] = [];
  for (const houseNo of marakaSthanas) {
    for (const id of chart.occupants[rasiOfHouse(houseNo)] ?? []) {
      if (GRAHAS.includes(id as GrahaId)) {
        marakaOccupants.push({ planet: id as GrahaId, name: PLANET_NAMES[id], house: houseNo });
      }
    }
  }

  const badhakaLordId = lordOf(badhakaHouse);
  const badhakaOccupants = (chart.occupants[rasiOfHouse(badhakaHouse)] ?? [])
    .filter((id): id is GrahaId => GRAHAS.includes(id as GrahaId));

  const isMarakaLord = (g: GrahaId) => marakaLordMap.has(g);

  const perHouse: BhavaRoleRow[] = [];
  for (let houseNo = 1; houseNo <= 12; houseNo++) {
    const rasi = rasiOfHouse(houseNo);
    const lord = RASIS[rasi].lord;
    const occupants = [...(chart.occupants[rasi] ?? [])];
    perHouse.push({
      house: houseNo,
      bhavaName: BHAVA_NAMES[houseNo - 1],
      rasi,
      rasiName: RASIS[rasi].name,
      lord,
      lordName: PLANET_NAMES[lord],
      isMarakaSthana: marakaSthanas.includes(houseNo),
      isBadhakaSthana: houseNo === badhakaHouse,
      lordIsMaraka: isMarakaLord(lord),
      lordIsBadhaka: lord === badhakaLordId,
      occupants,
      marakaOccupants: marakaSthanas.includes(houseNo)
        ? occupants.filter((id): id is GrahaId => GRAHAS.includes(id as GrahaId))
        : [],
    });
  }

  const badhakaLord = lordStatus(badhakaLordId, [badhakaHouse]);

  const statusText = (s: RoleLordStatus) => s.neutralized
    ? `${s.name.en} NEUTRALIZED (${s.neutralizedReasons.join('; ')}) — gives good results`
    : `${s.name.en} effective (in house ${s.placedInHouse})`;

  const explanation: Explanation = {
    method: 'Quality-based Tamil school: maraka sthanas by lagna quality are '
      + 'chara -> 2 & 7, sthira -> 3 & 8, ubhaya -> 7 & 11; their lords are the '
      + 'marakadhipatis and grahas occupying them acquire secondary maraka power. '
      + 'Badhaka sthana by lagna quality: chara -> 11th, sthira -> 9th, ubhaya -> 7th '
      + '(so for ubhaya lagnas the 7th lord is both maraka and badhaka). '
      + 'Neutralization: a maraka/badhaka lord that is debilitated (neecha) or placed '
      + 'in the 6th/8th/12th from lagna is neutralised and gives only good results. '
      + `This lagna (${RASIS[lagna].name.en}) is ${quality} (${QUALITY_TA[quality]}): `
      + `maraka sthanas ${marakaSthanas.join(' & ')}, badhaka sthana ${badhakaHouse} `
      + `(lord ${PLANET_NAMES[badhakaLordId].en}).`,
    meaning: 'Effective maraka lords\' periods call for extra care of health and longevity; '
      + 'the effective badhakadhipati\'s periods bring obstruction — pariharam is traditional. '
      + 'But a neutralised (நிவர்த்தி) maraka/badhaka lord — neecha or hidden in 6/8/12 — '
      + 'reverses and bestows good results in its periods.',
    factors: [
      `maraka lords: ${marakaLords.map((m) => `${statusText(m)} [rules ${m.rulesHouses.join(' & ')}]`).join('; ')}`,
      marakaOccupants.length > 0
        ? `secondary marakas (in ${marakaSthanas.join('/')}): ${marakaOccupants.map((m) => `${m.name.en} in ${m.house}`).join(', ')}`
        : 'no graha occupies the maraka sthanas',
      `badhaka: house ${badhakaHouse} — ${statusText(badhakaLord)}`,
    ],
    confidence: 0.95,
  };

  return {
    lagnaRasi: lagna,
    lagnaQuality: quality,
    marakaSthanas: [...marakaSthanas],
    marakaLords,
    marakaOccupants,
    badhakaSthana: badhakaHouse,
    badhakaLord,
    badhakaOccupants,
    perHouse,
    explanation,
  };
}
