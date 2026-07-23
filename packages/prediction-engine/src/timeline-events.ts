/**
 * Concrete per-year happenings (dasa phala).
 *
 * For each year of life the running bhukti lord is analysed against the birth
 * chart — the houses it RULES from lagna fire their significations, its
 * natural karakatva colours the period, age-gated event flags (marriage,
 * childbirth, career rise, property, foreign, education) fire when the lord
 * activates the matching house, the antara sub-periods give exact date ranges
 * inside the year, and the REAL Saturn/Jupiter transits of that year (computed
 * from ephemeris positions at the year midpoint) overlay Sade Sati / Ashtama
 * Sani / Guru bala. Every statement carries its basis.
 */
import {
  PLANET_NAMES, RASIS, antarasOf, ayanamsaDegrees, houseCountBetween,
  marakaBadhaka, normalizeDegrees, tropicalPosition,
} from '@jothidam/astro-engine';
import type {
  AyanamsaSystem, DasaPeriod, FullHoroscope, GrahaId, LocalizedName,
} from '@jothidam/astro-engine';
import type { YearEvent } from './types.js';

type Loc = LocalizedName;

/** What a house's activation (its lord's bhukti running) brings. */
const HOUSE_EVENTS: Record<number, { kind: YearEvent['kind']; text: Loc }> = {
  1:  { kind: 'family',   text: { en: 'A new personal chapter opens — identity, health and self-direction are recharged.', ta: 'புதிய தனிப்பட்ட தொடக்கம் — உடல்நலமும் சுய முன்னேற்றமும் புத்துயிர் பெறும்.' } },
  2:  { kind: 'finance',  text: { en: 'Money, savings, family and speech take centre stage; income matters get decided.', ta: 'பணம், சேமிப்பு, குடும்ப விவகாரங்கள் முன்னிலை பெறும்; வருமான முடிவுகள் உருவாகும்.' } },
  3:  { kind: 'family',   text: { en: 'Courage, siblings, short journeys and new skills are highlighted.', ta: 'தைரியம், சகோதர உறவு, சிறு பயணங்கள், புதிய திறன்கள் வளரும்.' } },
  4:  { kind: 'property', text: { en: 'Home, mother, vehicles and property matters are activated — good for settling the household.', ta: 'வீடு, தாய், வாகனம், சொத்து விஷயங்கள் இயங்கும் — குடும்ப நிலைப்பாட்டிற்கு நல்ல காலம்.' } },
  5:  { kind: 'children', text: { en: 'Children, education, creativity and romance come alive.', ta: 'குழந்தைகள், கல்வி, படைப்பாற்றல், காதல் சிறக்கும்.' } },
  6:  { kind: 'caution',  text: { en: 'Workload, health niggles, debts or disputes demand handling — persistence wins.', ta: 'வேலைப்பளு, சிறு உடல்நலக் குறை, கடன்/வழக்கு விவகாரங்கள் — விடாமுயற்சி வெல்லும்.' } },
  7:  { kind: 'marriage', text: { en: 'Marriage, partnership and public dealings are strongly activated.', ta: 'திருமணம், கூட்டு, ஒப்பந்த உறவுகள் வலுவாக இயங்கும்.' } },
  8:  { kind: 'caution',  text: { en: 'A transformative stretch — sudden turns, inheritance, research; avoid needless risk.', ta: 'மாற்றங்களின் காலம் — திடீர் திருப்பங்கள்; தேவையற்ற ரிஸ்க் வேண்டாம்.' } },
  9:  { kind: 'foreign',  text: { en: 'Fortune rises — father, long journeys, higher learning and dharma are favoured.', ta: 'அதிர்ஷ்டம் உயரும் — தந்தை, நீண்ட பயணம், மேற்படிப்பு, தர்ம காரியங்கள் சாதகம்.' } },
  10: { kind: 'career',   text: { en: 'Career, status and recognition are in the spotlight — act on ambitions.', ta: 'தொழில், பதவி, அங்கீகாரம் முன்னிலை — லட்சியங்களில் செயல்படுங்கள்.' } },
  11: { kind: 'finance',  text: { en: 'Gains, income growth and fulfilment of long-held wishes.', ta: 'லாபம், வருமான உயர்வு, நீண்டநாள் விருப்பங்கள் நிறைவேறும்.' } },
  12: { kind: 'foreign',  text: { en: 'Expenses, foreign connections or inward retreat — budget carefully; travel possible.', ta: 'செலவு, வெளிநாட்டு தொடர்பு, ஆன்மிக நாட்டம் — செலவில் கவனம்; பயண வாய்ப்பு.' } },
};

/** The natural flavour each bhukti lord gives its period. */
const KARAKA_EVENTS: Record<GrahaId, { kind: YearEvent['kind']; text: Loc }> = {
  sun:     { kind: 'career',    text: { en: 'Authority, government dealings and recognition define this period.', ta: 'அதிகாரம், அரசு தொடர்பு, அங்கீகாரம் இக்காலத்தின் அடையாளம்.' } },
  moon:    { kind: 'family',    text: { en: 'Emotional currents, mother and public contact shape the year.', ta: 'மனநிலை, தாய், மக்கள் தொடர்பு ஆண்டை வடிவமைக்கும்.' } },
  mars:    { kind: 'property',  text: { en: 'High energy and initiative — property and competition; guard against haste and accidents.', ta: 'உற்சாகமும் துணிச்சலும் — சொத்து, போட்டி; அவசரமும் விபத்தும் தவிர்க்கவும்.' } },
  mercury: { kind: 'education', text: { en: 'Business, contracts, learning and communication multiply.', ta: 'வியாபாரம், ஒப்பந்தம், கல்வி, தொடர்புகள் பெருகும்.' } },
  jupiter: { kind: 'finance',   text: { en: 'Expansion and blessings — wisdom, children, wealth and honour grow.', ta: 'விரிவும் அருளும் — ஞானம், குழந்தை, செல்வம், மதிப்பு உயரும்.' } },
  venus:   { kind: 'marriage',  text: { en: 'Comforts, relationships, vehicles and the arts flourish.', ta: 'சுகம், உறவுகள், வாகனம், கலை வளரும்.' } },
  saturn:  { kind: 'career',    text: { en: 'Slow, steady labour — discipline pays; delays are lessons, not denials.', ta: 'மெதுவான உறுதியான உழைப்பு — ஒழுக்கம் பலன் தரும்; தாமதம் பாடமே, மறுப்பல்ல.' } },
  rahu:    { kind: 'foreign',   text: { en: 'Sudden opportunities, foreign links and unconventional paths open.', ta: 'திடீர் வாய்ப்புகள், வெளிநாட்டு தொடர்புகள், புதுமையான பாதைகள் திறக்கும்.' } },
  ketu:    { kind: 'spiritual', text: { en: 'Detachment and spiritual growth; endings that set you free.', ta: 'பற்றின்மையும் ஆன்மிக வளர்ச்சியும்; விடுதலை தரும் நிறைவுகள்.' } },
};

/** Short antara labels for the in-year schedule. */
const KARAKA_MINI: Record<GrahaId, Loc> = {
  sun:     { en: 'authority & recognition', ta: 'அதிகாரம், அங்கீகாரம்' },
  moon:    { en: 'mind & family',           ta: 'மனம், குடும்பம்' },
  mars:    { en: 'action & property',       ta: 'செயல், சொத்து' },
  mercury: { en: 'business & study',        ta: 'வணிகம், கல்வி' },
  jupiter: { en: 'growth & blessings',      ta: 'வளர்ச்சி, அருள்' },
  venus:   { en: 'comfort & relationships', ta: 'சுகம், உறவு' },
  saturn:  { en: 'effort & patience',       ta: 'உழைப்பு, பொறுமை' },
  rahu:    { en: 'sudden shifts',           ta: 'திடீர் மாற்றங்கள்' },
  ketu:    { en: 'letting go',              ta: 'பற்றின்மை' },
};

const WEAK_SUFFIX: Loc = {
  en: ' (its lord is weak in the birth chart — results arrive late or with extra effort)',
  ta: ' (அதிபதி ஜாதகத்தில் பலவீனம் — பலன்கள் தாமதமாகவோ கூடுதல் முயற்சியிலோ கிடைக்கும்)',
};

interface LordRoles {
  ownedHouses: number[];
  occupiedHouse: number;
  quality: number; // 0..1 natal quality
}

export interface EventContext {
  h: FullHoroscope;
  roles: Record<GrahaId, LordRoles>;
  lordOfHouse: Record<number, GrahaId>;
  natalMoonRasi: number;
  ayanamsa: AyanamsaSystem;
  /** Marakadhipatis for this lagna (lords of the quality's maraka sthanas). */
  marakaLords: Set<GrahaId>;
  /** The maraka sthanas themselves (chara 2/7, sthira 3/8, ubhaya 7/11). */
  marakaSthanas: number[];
  /** Badhakadhipati and its sthana for this lagna. */
  badhakaLord: GrahaId;
  badhakaSthana: number;
  /** Role lords neutralised (நிவர்த்தி: neecha or in 6/8/12) -> good results. */
  neutralized: Set<GrahaId>;
  neutralizedReasons: Map<GrahaId, string>;
}

/** Build the once-per-chart lookup used by every year. */
export function buildEventContext(h: FullHoroscope, quality: (g: GrahaId) => number): EventContext {
  const asc = h.chart.ascendant.rasi;
  const lordOfHouse: Record<number, GrahaId> = {};
  for (let houseNo = 1; houseNo <= 12; houseNo++) {
    lordOfHouse[houseNo] = RASIS[(asc + houseNo - 1) % 12].lord;
  }
  const roles = {} as Record<GrahaId, LordRoles>;
  for (const p of h.chart.planets) {
    const g = p.id as GrahaId;
    if (!KARAKA_EVENTS[g]) continue;
    roles[g] = {
      ownedHouses: Object.entries(lordOfHouse).filter(([, l]) => l === g).map(([n]) => Number(n)),
      occupiedHouse: houseCountBetween(asc, p.rasi),
      quality: quality(g),
    };
  }
  const mb = h.houses?.marakaBadhaka ?? marakaBadhaka(h.chart);
  const neutralized = new Set<GrahaId>();
  const neutralizedReasons = new Map<GrahaId, string>();
  for (const m of mb.marakaLords) {
    if (m.neutralized) {
      neutralized.add(m.planet);
      neutralizedReasons.set(m.planet, m.neutralizedReasons.join('; '));
    }
  }
  if (mb.badhakaLord.neutralized) {
    neutralized.add(mb.badhakaLord.planet);
    if (!neutralizedReasons.has(mb.badhakaLord.planet)) {
      neutralizedReasons.set(mb.badhakaLord.planet, mb.badhakaLord.neutralizedReasons.join('; '));
    }
  }
  return {
    h, roles, lordOfHouse,
    natalMoonRasi: h.birthDetails.moonRasi.index,
    ayanamsa: h.time.ayanamsaSystem,
    marakaLords: new Set(mb.marakaLords.map((m) => m.planet)),
    marakaSthanas: [...mb.marakaSthanas],
    badhakaLord: mb.badhakaLord.planet,
    badhakaSthana: mb.badhakaSthana,
    neutralized,
    neutralizedReasons,
  };
}

function sidereal(planet: GrahaId, date: Date, system: AyanamsaSystem): number {
  return normalizeDegrees(tropicalPosition(planet, date).longitude - ayanamsaDegrees(system, date));
}

const houseTa = (n: number): string => `${n}ஆம் வீடு`;

function fmtRange(from: Date, to: Date): string {
  const f = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `${f(from)} – ${f(to)}`;
}

/** Age-gated concrete event flags fired by the bhukti lord's roles. */
function eventFlags(ctx: EventContext, bhukti: GrahaId, age: number, weak: boolean): YearEvent[] {
  const r = ctx.roles[bhukti];
  if (!r) return [];
  const out: YearEvent[] = [];
  const owns = (n: number) => r.ownedHouses.includes(n);
  const occupies = (n: number) => r.occupiedHouse === n;
  const suffix = (t: Loc): Loc => (weak ? { en: t.en + WEAK_SUFFIX.en, ta: t.ta + WEAK_SUFFIX.ta } : t);
  const lordName = PLANET_NAMES[bhukti].en;

  if (age >= 17 && age <= 42 && (owns(7) || bhukti === 'venus' || occupies(7))) {
    out.push({
      kind: 'marriage', emphasis: owns(7) ? 0.9 : 0.7,
      text: suffix({
        en: 'Strong marriage / alliance window — proposals and commitments are favoured this year.',
        ta: 'வலுவான திருமண வாய்ப்பு — வரன் பேச்சும் நிச்சயமும் இவ்வாண்டில் சாதகம்.',
      }),
      basis: owns(7)
        ? `bhukti lord ${lordName} rules the 7th house`
        : occupies(7) ? `bhukti lord ${lordName} occupies the 7th house` : 'Venus (kalatra karaka) bhukti',
    });
  }
  if (age >= 20 && age <= 42 && (owns(5) || bhukti === 'jupiter' || occupies(5))) {
    out.push({
      kind: 'children', emphasis: owns(5) ? 0.8 : 0.6,
      text: suffix({
        en: 'Favourable for childbirth / conception — the 5th house of progeny is activated.',
        ta: 'குழந்தை பாக்கியத்திற்கு சாதகம் — புத்திர ஸ்தானம் (5ஆம் வீடு) இயங்குகிறது.',
      }),
      basis: owns(5) ? `bhukti lord ${lordName} rules the 5th house`
        : occupies(5) ? `bhukti lord ${lordName} occupies the 5th house` : 'Jupiter (putra karaka) bhukti',
    });
  }
  if (age >= 19 && age <= 62 && (owns(10) || owns(11))) {
    out.push({
      kind: 'career', emphasis: 0.8,
      text: suffix({
        en: 'Career advancement likely — promotion, a new role, or visible business growth.',
        ta: 'தொழில் முன்னேற்றம் — பதவி உயர்வு, புதிய பொறுப்பு அல்லது வியாபார வளர்ச்சி.',
      }),
      basis: `bhukti lord ${lordName} rules house ${owns(10) ? 10 : 11}`,
    });
  }
  if (age >= 23 && age <= 65 && (owns(4) || (bhukti === 'mars' && owns(4)))) {
    out.push({
      kind: 'property', emphasis: 0.7,
      text: suffix({
        en: 'A good window to acquire a home, vehicle or land.',
        ta: 'வீடு, வாகனம் அல்லது நிலம் வாங்க நல்ல காலம்.',
      }),
      basis: `bhukti lord ${lordName} rules the 4th house`,
    });
  }
  if (age >= 16 && age <= 60 && (owns(12) || owns(9) || bhukti === 'rahu')) {
    out.push({
      kind: 'foreign', emphasis: bhukti === 'rahu' ? 0.75 : 0.6,
      text: suffix({
        en: 'Foreign travel, relocation or overseas connections are possible.',
        ta: 'வெளிநாட்டு பயணம், இடமாற்றம் அல்லது வெளிநாட்டு தொடர்பு சாத்தியம்.',
      }),
      basis: bhukti === 'rahu' ? 'Rahu (videsha karaka) bhukti' : `bhukti lord ${lordName} rules house ${owns(12) ? 12 : 9}`,
    });
  }
  if (age >= 4 && age <= 26 && (owns(4) || owns(5) || bhukti === 'mercury' || bhukti === 'jupiter')) {
    out.push({
      kind: 'education', emphasis: 0.6,
      text: suffix({
        en: 'Studies, examinations and new qualifications are favoured.',
        ta: 'படிப்பு, தேர்வுகள், புதிய கல்வித் தகுதிகள் சாதகம்.',
      }),
      basis: owns(4) || owns(5) ? `bhukti lord ${lordName} rules house ${owns(4) ? 4 : 5}` : `${lordName} (vidya karaka) bhukti`,
    });
  }
  const isNeutralized = ctx.neutralized.has(bhukti);
  const nReason = ctx.neutralizedReasons.get(bhukti) ?? '';
  if (ctx.marakaLords.has(bhukti)) {
    const sthanas = ctx.marakaSthanas.join('/');
    out.push(isNeutralized
      ? {
        kind: 'family', emphasis: 0.6,
        text: {
          en: `Neutralized marakadhipati bhukti — ${lordName} is ${nReason}, so its period reverses and gives good results.`,
          ta: `நிவர்த்தி பெற்ற மாரகாதிபதி புத்தி — ${PLANET_NAMES[bhukti].ta} நீசம்/மறைவு அடைந்துள்ளதால் இக்காலம் நற்பலன்களையே தரும்.`,
        },
        basis: `marakadhipati ${lordName} neutralized: ${nReason}`,
      }
      : {
        kind: 'caution', emphasis: age >= 60 ? 0.7 : 0.5,
        text: {
          en: `Marakadhipati bhukti (${lordName} rules a maraka sthana ${sthanas}) — attend to health and vitality; measured routines and timely checkups advised${age >= 60 ? ', especially at this age' : ''}.`,
          ta: `மாரகாதிபதி புத்தி (${PLANET_NAMES[bhukti].ta}, மாரக ஸ்தானம் ${sthanas}) — உடல்நலம், உயிர்ச்சக்தியில் கவனம்; முறையான உடல் பரிசோதனை நல்லது${age >= 60 ? '; இவ்வயதில் கூடுதல் கவனம் தேவை' : ''}.`,
        },
        basis: `bhukti lord ${lordName} is a marakadhipati (lord of maraka sthana ${sthanas}) for this lagna`,
      });
  }
  if (bhukti === ctx.badhakaLord) {
    out.push(isNeutralized
      ? {
        kind: 'family', emphasis: 0.6,
        text: {
          en: `Neutralized badhakadhipati bhukti — ${lordName} is ${nReason}, so obstruction reverses into support.`,
          ta: `நிவர்த்தி பெற்ற பாதகாதிபதி புத்தி — ${PLANET_NAMES[bhukti].ta} நீசம்/மறைவு அடைந்துள்ளதால் தடைகள் நீங்கி நற்பலன் தரும்.`,
        },
        basis: `badhakadhipati ${lordName} neutralized: ${nReason}`,
      }
      : {
        kind: 'caution', emphasis: 0.55,
        text: {
          en: `Badhakadhipati bhukti (${lordName} rules the ${ctx.badhakaSthana}th, the badhaka sthana) — obstacles can arise from unexpected quarters; badhaka pariharam is the traditional remedy.`,
          ta: `பாதகாதிபதி புத்தி (${PLANET_NAMES[bhukti].ta}, ${ctx.badhakaSthana}ஆம் வீடு பாதக ஸ்தானம்) — எதிர்பாராத தடைகள் வரலாம்; பாதக பரிகாரம் மரபு வழி.`,
        },
        basis: `bhukti lord ${lordName} is the badhakadhipati (lord of house ${ctx.badhakaSthana}) for this lagna`,
      });
  }
  if (owns(6) || owns(8) || (weak && ['mars', 'saturn', 'rahu', 'ketu'].includes(bhukti))) {
    out.push({
      kind: 'health', emphasis: 0.6,
      text: {
        en: 'Watch health and disputes; keep routines, finances and paperwork clean this year.',
        ta: 'உடல்நலம், வழக்கு விவகாரங்களில் கவனம்; வழக்கங்களையும் ஆவணங்களையும் ஒழுங்குடன் வையுங்கள்.',
      },
      basis: owns(6) || owns(8)
        ? `bhukti lord ${lordName} rules dusthana house ${owns(6) ? 6 : 8}`
        : `weak natural malefic ${lordName} bhukti`,
    });
  }
  return out;
}

/** Real Saturn/Jupiter transit overlay for the year (computed at midpoint). */
function transitEvents(ctx: EventContext, yearMid: Date): YearEvent[] {
  const out: YearEvent[] = [];
  const satRasi = Math.floor(sidereal('saturn', yearMid, ctx.ayanamsa) / 30);
  const jupRasi = Math.floor(sidereal('jupiter', yearMid, ctx.ayanamsa) / 30);
  const satHouse = houseCountBetween(ctx.natalMoonRasi, satRasi);
  const jupHouse = houseCountBetween(ctx.natalMoonRasi, jupRasi);
  const satSign = RASIS[satRasi].name;
  const jupSign = RASIS[jupRasi].name;

  if (satHouse === 12 || satHouse === 1 || satHouse === 2) {
    const phase = satHouse === 12 ? 0 : satHouse === 1 ? 1 : 2;
    const texts: Loc[] = [
      { en: `Sade Sati begins (Saturn in ${satSign.en}, 12th from Moon) — pace yourself; avoid overcommitment.`, ta: `ஏழரை சனி தொடக்கம் (சனி ${satSign.ta}) — அவசர முடிவுகள் வேண்டாம்.` },
      { en: `Sade Sati peak (Saturn over your Moon sign, ${satSign.en}) — mind and health need care; steady discipline carries you through.`, ta: `ஏழரை சனி உச்சம் (சனி ${satSign.ta}) — மனமும் உடலும் கவனம்; ஒழுக்கமே துணை.` },
      { en: `Sade Sati final phase (Saturn in ${satSign.en}, 2nd from Moon) — finances and family matters ask patience.`, ta: `ஏழரை சனி இறுதி (சனி ${satSign.ta}) — நிதி, குடும்ப விஷயங்களில் பொறுமை.` },
    ];
    out.push({ kind: 'transit', emphasis: 0.8, text: texts[phase], basis: `transit Saturn in ${satSign.en}, house ${satHouse} from natal Moon` });
  } else if (satHouse === 8) {
    out.push({
      kind: 'transit', emphasis: 0.7,
      text: { en: `Ashtama Sani (Saturn in ${satSign.en}, 8th from Moon) — a testing transit; avoid big risks, honour your health.`, ta: `அஷ்டம சனி (சனி ${satSign.ta}) — பெரிய ரிஸ்க் வேண்டாம்; உடல்நலம் முக்கியம்.` },
      basis: `transit Saturn house ${satHouse} from Moon`,
    });
  } else if (satHouse === 4) {
    out.push({
      kind: 'transit', emphasis: 0.55,
      text: { en: `Ardha-ashtama Sani (Saturn in ${satSign.en}, 4th from Moon) — domestic pressures; support home and mother.`, ta: `அர்த்தாஷ்டம சனி (சனி ${satSign.ta}) — வீட்டு விவகாரங்களில் அழுத்தம்.` },
      basis: `transit Saturn house ${satHouse} from Moon`,
    });
  } else if ([3, 6, 11].includes(satHouse)) {
    out.push({
      kind: 'transit', emphasis: 0.5,
      text: { en: `Saturn transits favourably (${satSign.en}, house ${satHouse} from Moon) — hard work converts to durable results.`, ta: `சனி சாதகம் (${satSign.ta}) — உழைப்பு நிலையான பலன் தரும்.` },
      basis: `transit Saturn house ${satHouse} from Moon`,
    });
  }

  if ([2, 5, 7, 9, 11].includes(jupHouse)) {
    out.push({
      kind: 'transit', emphasis: 0.6,
      text: { en: `Jupiter blesses the year (in ${jupSign.en}, house ${jupHouse} from Moon) — auspicious for ceremonies, growth and beginnings.`, ta: `குரு பலம் உண்டு (${jupSign.ta}) — சுப காரியங்களுக்கு உகந்த ஆண்டு.` },
      basis: `transit Jupiter house ${jupHouse} from Moon`,
    });
  } else if ([4, 8, 12].includes(jupHouse)) {
    out.push({
      kind: 'transit', emphasis: 0.4,
      text: { en: `Jupiter transits house ${jupHouse} (${jupSign.en}) — temper optimism with diligence before expanding.`, ta: `குரு ${houseTa(jupHouse)} (${jupSign.ta}) — விரிவாக்கத்தில் நிதானம் தேவை.` },
      basis: `transit Jupiter house ${jupHouse} from Moon`,
    });
  }
  return out;
}

/** Antara sub-periods overlapping the year — the exact in-year schedule. */
function antaraSchedule(bhuktis: DasaPeriod[], yearStart: number, yearEnd: number): YearEvent[] {
  const out: YearEvent[] = [];
  for (const b of bhuktis) {
    if (b.end.getTime() <= yearStart || b.start.getTime() >= yearEnd) continue;
    for (const a of antarasOf(b)) {
      const s = Math.max(a.start.getTime(), yearStart);
      const e = Math.min(a.end.getTime(), yearEnd);
      if (e - s < 15 * 86400000) continue; // skip slivers < 15 days
      const mini = KARAKA_MINI[a.lord];
      out.push({
        kind: 'period',
        emphasis: 0.3,
        text: {
          en: `${PLANET_NAMES[b.lord].en.split(' ')[0]}–${PLANET_NAMES[a.lord].en.split(' ')[0]} antara: ${mini.en}`,
          ta: `${PLANET_NAMES[b.lord].ta}–${PLANET_NAMES[a.lord].ta} அந்தரம்: ${mini.ta}`,
        },
        basis: fmtRange(new Date(s), new Date(e)),
        fromIso: new Date(s).toISOString(),
        toIso: new Date(e).toISOString(),
      });
    }
  }
  return out.sort((x, y) => (x.fromIso! < y.fromIso! ? -1 : 1)).slice(0, 8);
}

/** All concrete events of one year. */
export function buildYearEvents(
  ctx: EventContext,
  maha: DasaPeriod,
  bhukti: DasaPeriod,
  allBhuktis: DasaPeriod[],
  yearStartMs: number,
  age: number,
): YearEvent[] {
  const out: YearEvent[] = [];
  const yearEndMs = yearStartMs + 365.25 * 86400000;
  const r = ctx.roles[bhukti.lord];
  const weak = (r?.quality ?? 0.5) < 0.42;

  // New mahadasa starting this year is a life-chapter marker.
  if (maha.start.getTime() >= yearStartMs && maha.start.getTime() < yearEndMs) {
    const mini = KARAKA_MINI[maha.lord];
    out.push({
      kind: 'period', emphasis: 0.9,
      text: {
        en: `A new ${PLANET_NAMES[maha.lord].en.split(' ')[0]} mahadasa begins — a ${Math.round(maha.fullYears ?? maha.years)}-year chapter of ${mini.en}.`,
        ta: `புதிய ${PLANET_NAMES[maha.lord].ta} மகாதசை தொடங்குகிறது — ${Math.round(maha.fullYears ?? maha.years)} ஆண்டு ${mini.ta} காலம்.`,
      },
      basis: `mahadasa change on ${maha.start.toISOString().slice(0, 10)}`,
      fromIso: maha.start.toISOString(),
    });
  }

  // Houses ruled by the bhukti lord fire their significations.
  for (const houseNo of r?.ownedHouses ?? []) {
    const ev = HOUSE_EVENTS[houseNo];
    out.push({
      kind: ev.kind,
      emphasis: 0.55 + (r ? (r.quality - 0.5) * 0.4 : 0),
      text: weak ? { en: ev.text.en + WEAK_SUFFIX.en, ta: ev.text.ta + WEAK_SUFFIX.ta } : ev.text,
      basis: `bhukti lord ${PLANET_NAMES[bhukti.lord].en} rules house ${houseNo} from lagna`,
    });
  }

  // Natural karakatva of the bhukti lord.
  const kk = KARAKA_EVENTS[bhukti.lord];
  if (kk) {
    out.push({
      kind: kk.kind, emphasis: 0.5,
      text: kk.text,
      basis: `natural karakatva of bhukti lord ${PLANET_NAMES[bhukti.lord].en}${r ? `, natal quality ${(r.quality * 100).toFixed(0)}%` : ''}`,
    });
  }

  out.push(...eventFlags(ctx, bhukti.lord, age, weak));
  out.push(...transitEvents(ctx, new Date(yearStartMs + 182 * 86400000)));

  // Dedupe by kind+text, keep highest emphasis, sort strongest first.
  const seen = new Map<string, YearEvent>();
  for (const e of out) {
    const key = `${e.kind}:${e.text.en}`;
    if (!seen.has(key) || seen.get(key)!.emphasis < e.emphasis) seen.set(key, e);
  }
  const main = [...seen.values()].sort((a, b) => b.emphasis - a.emphasis);

  return [...main, ...antaraSchedule(allBhuktis, yearStartMs, yearEndMs)];
}
