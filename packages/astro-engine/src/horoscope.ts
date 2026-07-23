/**
 * Horoscope facade: one call assembles the complete Tamil horoscope from a
 * birth input — time context, rasi chart, navagraha strengths, houses/bhava,
 * all 16 vargas, vimshottari dasa, yogas, doshas, current transits
 * (gochara + sade sati), lucky factors and prioritised remedies.
 */
import { GRAHAS, PLANET_NAMES, RASIS } from './core/constants.js';
import { NAKSHATRAS } from './core/nakshatra-data.js';
import { computeRasiChart } from './core/chart.js';
import { formatDms } from './core/time.js';
import type {
  BirthInput, EngineOptions, Explanation, GrahaId, RasiChart, TimeContext,
} from './core/types.js';
import { computeAllStrengths, PlanetStrengthReport } from './modules/strength.js';
import {
  bhavaCusps, functionalNature, houseAspects, houseStrength, planetsInBhava,
  wholeSignHouses, WholeSignHouse, BhavaCusp, BhavaPlacement, HouseAspects,
  FunctionalAssessment, HouseStrengthResult,
} from './modules/houses.js';
import { marakaBadhaka, MarakaBadhakaReport } from './modules/maraka-badhaka.js';
import { detectSamyoga, SamyogaResult } from './modules/samyoga.js';
import { detectNakshatraParivartana, NakshatraParivartanaResult } from './modules/nakshatra-parivartana.js';
import { computeAllVargas, VargaSet } from './modules/vargas.js';
import {
  DasaChain, DasaTree, bhuktisOf, dasaChainAt, vimshottariDasa,
} from './modules/dasa.js';
import { detectYogas, YogaResult } from './modules/yogas.js';
import { detectDoshas, DoshaResult } from './modules/doshas.js';
import { gochara, GocharaReport, sadeSati, SadeSatiReport, transitSnapshot } from './modules/transits.js';
import { luckyFactors, LuckyFactors } from './modules/lucky.js';
import { remediesFor, RemedyRecommendation } from './modules/remedies.js';
import type { Explained } from './core/types.js';

export interface PlanetSummaryRow {
  id: string;
  name: { en: string; ta: string };
  siderealLongitude: number;
  degreeDms: string;
  rasi: number;
  rasiName: { en: string; ta: string };
  degreesInRasi: number;
  nakshatra: { en: string; ta: string };
  pada: number;
  nakshatraLord: GrahaId;
  retrograde: boolean;
  speed: number;
  latitude: number;
}

export interface FullHoroscope {
  input: BirthInput;
  time: TimeContext;
  chart: RasiChart;
  planetTable: PlanetSummaryRow[];
  birthDetails: {
    lagna: { rasi: number; name: { en: string; ta: string }; degree: string };
    moonRasi: { index: number; name: { en: string; ta: string } };
    janmaNakshatra: { index: number; name: { en: string; ta: string }; pada: number; lord: GrahaId };
    tamilWeekday: { en: string; ta: string };
  };
  strengths: Record<GrahaId, Explained<PlanetStrengthReport>>;
  houses: {
    wholeSign: Explained<WholeSignHouse[]>;
    cusps: Explained<BhavaCusp[]>;
    bhavaPlacements: Explained<BhavaPlacement[]>;
    aspects: Explained<HouseAspects[]>;
    functional: Explained<FunctionalAssessment[]>;
    strengths: Explained<HouseStrengthResult>[];
    /** Maraka (2/7) and badhaka lords + per-bhava role flags. */
    marakaBadhaka: MarakaBadhakaReport;
  };
  vargas: Explained<VargaSet>;
  dasa: {
    tree: DasaTree;
    current: DasaChain | null;
    /** Bhuktis of the current mahadasa for quick display. */
    currentBhuktis: ReturnType<typeof bhuktisOf> | null;
  };
  yogas: YogaResult[];
  doshas: DoshaResult[];
  /** The school's graha association (இணைவு/பார்வை) rules — all 5, present or not. */
  samyoga: SamyogaResult[];
  /** Star-level exchanges (நட்சத்திர சார பரிவர்த்தனை) — only fired ones. */
  nakshatraParivartana: NakshatraParivartanaResult[];
  transits: {
    gochara: GocharaReport;
    sadeSati: SadeSatiReport;
  };
  lucky: LuckyFactors;
  remedies: RemedyRecommendation[];
  explanation: Explanation;
}

/**
 * Compute the complete horoscope.
 * @param referenceDate "now" for dasa/transit state — passed explicitly so the
 *                      engine stays deterministic and cacheable.
 */
export function computeFullHoroscope(
  input: BirthInput,
  referenceDate: Date,
  options: EngineOptions = {},
): FullHoroscope {
  const { time, chart } = computeRasiChart(input, options);

  const planetTable: PlanetSummaryRow[] = chart.planets.map((p) => ({
    id: p.id,
    name: PLANET_NAMES[p.id],
    siderealLongitude: p.siderealLongitude,
    degreeDms: formatDms(p.degreesInRasi),
    rasi: p.rasi,
    rasiName: RASIS[p.rasi].name,
    degreesInRasi: p.degreesInRasi,
    nakshatra: NAKSHATRAS[p.nakshatra.index].name,
    pada: p.nakshatra.pada,
    nakshatraLord: p.nakshatra.lord,
    retrograde: p.retrograde,
    speed: p.speed,
    latitude: p.latitude,
  }));

  const moon = chart.planets.find((p) => p.id === 'moon')!;
  const strengths = computeAllStrengths(chart);
  const cusps = bhavaCusps(chart.ascendant);

  const tree = vimshottariDasa(moon.nakshatra, time.utcDate);
  let current: DasaChain | null = null;
  try {
    current = dasaChainAt(tree, referenceDate);
  } catch {
    current = null; // reference date outside the 120-year span
  }

  const snapshot = transitSnapshot(referenceDate, options.ayanamsa ?? 'lahiri');
  const doshas = detectDoshas(chart);

  const weakPlanets = GRAHAS.filter((g) => strengths[g] && strengths[g].value.score < 45);
  const remedies = remediesFor({
    weakPlanets,
    doshaKeys: [...new Set(doshas.filter((d) => d.present && !d.cancelled).flatMap((d) => d.remedyKeys))]
      .filter((k) => !GRAHAS.includes(k as GrahaId)),
    dasaLord: current?.mahadasa.period.lord,
  });

  return {
    input,
    time,
    chart,
    planetTable,
    birthDetails: {
      lagna: {
        rasi: chart.ascendant.rasi,
        name: RASIS[chart.ascendant.rasi].name,
        degree: formatDms(chart.ascendant.degreesInRasi),
      },
      moonRasi: { index: moon.rasi, name: RASIS[moon.rasi].name },
      janmaNakshatra: {
        index: moon.nakshatra.index,
        name: NAKSHATRAS[moon.nakshatra.index].name,
        pada: moon.nakshatra.pada,
        lord: moon.nakshatra.lord,
      },
      tamilWeekday: (() => {
        // weekday of the local birth date
        const d = new Date(time.utcDate.getTime() + time.utcOffsetMinutes * 60000);
        const names = [
          { en: 'Sunday', ta: 'ஞாயிற்றுக்கிழமை' }, { en: 'Monday', ta: 'திங்கட்கிழமை' },
          { en: 'Tuesday', ta: 'செவ்வாய்க்கிழமை' }, { en: 'Wednesday', ta: 'புதன்கிழமை' },
          { en: 'Thursday', ta: 'வியாழக்கிழமை' }, { en: 'Friday', ta: 'வெள்ளிக்கிழமை' },
          { en: 'Saturday', ta: 'சனிக்கிழமை' },
        ];
        return names[d.getUTCDay()];
      })(),
    },
    strengths,
    houses: {
      wholeSign: wholeSignHouses(chart),
      cusps,
      bhavaPlacements: planetsInBhava(chart.planets, cusps.value),
      aspects: houseAspects(chart),
      functional: functionalNature(chart.ascendant.rasi),
      strengths: Array.from({ length: 12 }, (_, i) => houseStrength(i + 1, chart)),
      marakaBadhaka: marakaBadhaka(chart),
    },
    vargas: computeAllVargas(chart),
    dasa: {
      tree,
      current,
      currentBhuktis: current ? bhuktisOf(current.mahadasa.period) : null,
    },
    yogas: detectYogas(chart),
    doshas,
    samyoga: detectSamyoga(chart),
    nakshatraParivartana: detectNakshatraParivartana(chart),
    transits: {
      gochara: gochara(moon.rasi, snapshot, referenceDate),
      sadeSati: sadeSati(moon.rasi, snapshot, referenceDate, options.ayanamsa ?? 'lahiri'),
    },
    lucky: luckyFactors(chart),
    remedies,
    explanation: {
      method: 'Birth time resolved to UTC via the IANA timezone of the coordinates; Julian Day, '
        + 'sidereal time and true obliquity computed; apparent geocentric ecliptic positions from '
        + 'the astronomy engine (VSOP87-class); ayanamsa applied for sidereal longitudes; lagna from '
        + 'RAMC/obliquity/latitude; then every classical module (strength, bhava, shodasavarga, '
        + 'vimshottari, yoga, dosha, gochara, remedies) evaluated on those positions.',
      meaning: 'A complete Tamil horoscope in which every statement is traceable to a computed '
        + 'astronomical quantity and a named classical rule.',
      factors: [
        `ayanamsa ${time.ayanamsaSystem} = ${formatDms(time.ayanamsaDegrees)}`,
        `JD(UT) = ${time.julianDayUt.toFixed(6)}`,
        `LST = ${(time.lstDegrees / 15).toFixed(4)} h`,
      ],
      confidence: 1,
    },
  };
}
