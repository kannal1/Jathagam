/**
 * Date-wise timeline: the actual Vimshottari bhukti periods with EXACT
 * start/end dates (not calendar-year buckets), each scored with the same
 * maraka/badhaka-aware lord-quality model as the year timeline, and expanded
 * one level further into antara sub-periods with exact dates.
 *
 * Tone formula matches lifeTimeline: 0.45 x mahadasa lord quality +
 * 0.55 x bhukti lord quality (antara tone: 0.3/0.3/0.4 blend), where the
 * quality already carries the marakadhipati (-0.07) / badhakadhipati (-0.09)
 * burden of the quality-based Tamil school.
 */
import {
  FullHoroscope, PLANET_NAMES, RASIS, antarasOf, bhuktisOf,
} from '@jothidam/astro-engine';
import type { GrahaId, LocalizedName } from '@jothidam/astro-engine';
import { polarityOf } from './scoring.js';
import {
  lordQuality, lordQualityBreakdown, nakParivartanaRoles, parivartanaRoles,
  samyogaRoles, specialRoles,
} from './timeline.js';
import type { DateTimelineEntry } from './types.js';

const YEAR_MS = 365.25 * 86400000;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Short activation labels for the houses a bhukti lord rules. */
const HOUSE_MINI: Record<number, LocalizedName> = {
  1:  { en: 'self & health',          ta: 'சுயம், உடல்நலம்' },
  2:  { en: 'wealth & family',        ta: 'பணம், குடும்பம்' },
  3:  { en: 'courage & siblings',     ta: 'தைரியம், சகோதரம்' },
  4:  { en: 'home & mother',          ta: 'வீடு, தாய்' },
  5:  { en: 'children & education',   ta: 'குழந்தை, கல்வி' },
  6:  { en: 'health & disputes',      ta: 'நோய், வழக்கு' },
  7:  { en: 'marriage & partnership', ta: 'திருமணம், கூட்டு' },
  8:  { en: 'obstacles & longevity',  ta: 'தடை, ஆயுள்' },
  9:  { en: 'fortune & dharma',       ta: 'பாக்கியம், தர்மம்' },
  10: { en: 'career & status',        ta: 'தொழில், பதவி' },
  11: { en: 'gains & income',         ta: 'லாபம், வருமானம்' },
  12: { en: 'expense & foreign',      ta: 'செலவு, வெளிநாடு' },
};

const HEADLINES: Record<'favourable' | 'mixed' | 'challenging', LocalizedName> = {
  favourable:  { en: 'A supportive period — move plans forward', ta: 'சாதகமான காலம் — திட்டங்களை முன்னெடுங்கள்' },
  mixed:       { en: 'A mixed period — prioritise and pace',     ta: 'கலவையான காலம் — முன்னுரிமை தேவை' },
  challenging: { en: 'A testing period — consolidate, use remedies', ta: 'சவாலான காலம் — நிதானமும் பரிகாரமும் தேவை' },
};

/** Houses (1..12) ruled by a graha, counted from the lagna. */
function ownedHouses(h: FullHoroscope, g: GrahaId): number[] {
  const asc = h.chart.ascendant.rasi;
  const out: number[] = [];
  for (let houseNo = 1; houseNo <= 12; houseNo++) {
    if (RASIS[(asc + houseNo - 1) % 12].lord === g) out.push(houseNo);
  }
  return out;
}

/** The complete date-wise bhukti timeline (birth -> +120y), with antaras. */
export function dateWiseTimeline(h: FullHoroscope): DateTimelineEntry[] {
  const roles = specialRoles(h);
  const birth = h.time.utcDate.getTime();
  const q = new Map<GrahaId, number>();
  const quality = (g: GrahaId) => {
    if (!q.has(g)) q.set(g, lordQuality(h, g));
    return q.get(g)!;
  };
  const sthanas = roles.marakaSthanas.join('/');
  const out: DateTimelineEntry[] = [];

  for (const maha of h.dasa.tree.mahadasas) {
    const qm = quality(maha.lord);
    for (const bhukti of bhuktisOf(maha)) {
      const qb = quality(bhukti.lord);
      const tone = Math.round(clamp(qm * 0.45 + qb * 0.55, 0, 1) * 100);
      const polarity = polarityOf(tone);
      const maraka = roles.maraka.has(bhukti.lord);
      const badhaka = bhukti.lord === roles.badhaka;
      const neutralizedRole = (maraka || badhaka) && roles.neutralized.has(bhukti.lord);
      const nReason = roles.neutralizedReasons.get(bhukti.lord) ?? '';
      const bhuktiName = PLANET_NAMES[bhukti.lord];

      const notes: DateTimelineEntry['notes'] = [];
      const owned = ownedHouses(h, bhukti.lord);
      if (owned.length > 0) {
        notes.push({
          text: {
            en: `Activates ${owned.map((n) => `house ${n} (${HOUSE_MINI[n].en})`).join(', ')}.`,
            ta: `${owned.map((n) => `${n}ஆம் வீடு (${HOUSE_MINI[n].ta})`).join(', ')} இயங்கும்.`,
          },
          basis: `bhukti lord ${bhuktiName.en} rules house ${owned.join(' & ')} from lagna`,
        });
      }
      if (neutralizedRole) {
        notes.push({
          text: {
            en: `Neutralized ${maraka ? 'marakadhipati' : ''}${maraka && badhaka ? ' & ' : ''}${badhaka ? 'badhakadhipati' : ''} — ${bhuktiName.en.split(' ')[0]} is ${nReason}, so this period reverses and gives good results.`,
            ta: `நிவர்த்தி பெற்ற ${maraka ? 'மாரகாதிபதி' : ''}${maraka && badhaka ? ' & ' : ''}${badhaka ? 'பாதகாதிபதி' : ''} — ${bhuktiName.ta} நீசம்/மறைவு (6,8,12) அடைந்துள்ளதால் இக்காலம் நற்பலன்களையே தரும்.`,
          },
          basis: `role lord neutralized: ${nReason}`,
        });
      } else {
        if (maraka) {
          notes.push({
            text: {
              en: `Marakadhipati period (lord of maraka sthana ${sthanas}) — health and vitality need care.`,
              ta: `மாரகாதிபதி காலம் (மாரக ஸ்தானம் ${sthanas}) — உடல்நலத்தில் கவனம் தேவை.`,
            },
            basis: `${bhuktiName.en} is a marakadhipati for this ${roles.marakaSthanas.join('&')}-sthana lagna quality`,
          });
        }
        if (badhaka) {
          notes.push({
            text: {
              en: `Badhakadhipati period (lord of house ${roles.badhakaSthana}) — pre-empt obstructions; badhaka pariharam advised.`,
              ta: `பாதகாதிபதி காலம் (${roles.badhakaSthana}ஆம் வீடு) — தடைகளை முன்கூட்டி எதிர்கொள்ளுங்கள்; பரிகாரம் நல்லது.`,
            },
            basis: `${bhuktiName.en} is the badhakadhipati (lord of house ${roles.badhakaSthana})`,
          });
        }
      }
      if (qb < 0.42) {
        notes.push({
          text: {
            en: 'The period lord is weak in the birth chart — results arrive late or with extra effort.',
            ta: 'காலாதிபதி ஜாதகத்தில் பலவீனம் — பலன்கள் தாமதமாகும்; கூடுதல் முயற்சி தேவை.',
          },
          basis: `natal quality of ${bhuktiName.en}: ${(qb * 100).toFixed(0)}%`,
        });
      }

      // Samyoga (இணைவு/பார்வை) rules the bhukti lord participates in.
      const sy = samyogaRoles(h);
      const syPair = sy.badPair.get(bhukti.lord);
      if (syPair) {
        notes.push({
          text: {
            en: `${syPair.name.en} holds in the birth chart — this period carries it: ${syPair.effect.en}`,
            ta: `${syPair.name.ta} ஜாதகத்தில் உள்ளது — இக்காலம் அதை வெளிப்படுத்தும்: ${syPair.effect.ta}`,
          },
          basis: `natal ${syPair.associations.map((x) => `${x.a} ↔ ${x.b} (${x.how})`).join(', ')}`,
        });
      }
      const syGroup = sy.groupYoga.get(bhukti.lord);
      if (syGroup) {
        notes.push({
          text: {
            en: `${syGroup.name.en} holds — this period expresses the yoga: ${syGroup.effect.en}`,
            ta: `${syGroup.name.ta} அமைந்துள்ளது — இக்காலம் யோக பலன் தரும்.`,
          },
          basis: `pure group of ${syGroup.participants.join(', ')} (strength ${(syGroup.strength * 100).toFixed(0)}%)`,
        });
      }

      // Parivartana yoga: the exchanging lords' periods carry the exchange.
      const pv = parivartanaRoles(h).get(bhukti.lord);
      if (pv) {
        const houses = pv.yoga.housesInvolved.join(' ↔ ');
        const texts: Record<typeof pv.kind, { en: string; ta: string }> = {
          Maha: {
            en: `Maha Parivartana yoga (houses ${houses}) — this period makes the exchanged houses feed each other; strong, durable gains.`,
            ta: `மகா பரிவர்த்தனை யோகம் (வீடுகள் ${houses}) — இக்காலத்தில் இரு வீடுகளும் ஒன்றையொன்று வலுப்படுத்தி நிலையான நன்மை தரும்.`,
          },
          Khala: {
            en: `Khala Parivartana (houses ${houses}) — results fluctuate through this period but settle positive.`,
            ta: `கள பரிவர்த்தனை (வீடுகள் ${houses}) — பலன்கள் ஏற்ற இறக்கமாக இருந்து இறுதியில் நன்மை தரும்.`,
          },
          Dainya: {
            en: `Dainya Parivartana (houses ${houses}) — initial difficulty in this period; gains follow persistence.`,
            ta: `தைன்ய பரிவர்த்தனை (வீடுகள் ${houses}) — முதலில் சிரமம்; விடாமுயற்சிக்குப் பின் நன்மை.`,
          },
        };
        notes.push({
          text: texts[pv.kind],
          basis: `natal exchange between ${pv.yoga.participants.join(' and ')} (${pv.yoga.explanation.method.slice(0, 80)}…)`,
        });
      }

      // Star-level exchange (நட்சத்திர சார பரிவர்த்தனை): the partner's
      // significations also deliver through this lord's period.
      const npv = nakParivartanaRoles(h).get(bhukti.lord);
      if (npv) {
        const partner = npv.planets.find((p) => p !== bhukti.lord)!;
        const partnerName = PLANET_NAMES[partner];
        const own = npv.stars.find((s) => s.planet === bhukti.lord)!;
        notes.push({
          text: {
            en: `${npv.name.en}: ${bhuktiName.en.split(' ')[0]} sits in ${own.nakshatraName.en} (${partnerName.en.split(' ')[0]}'s star) and vice versa — this period also delivers ${partnerName.en.split(' ')[0]}'s results. ${npv.effect.en}`,
            ta: `நட்சத்திர சார பரிவர்த்தனை: ${bhuktiName.ta} ${own.nakshatraName.ta} (${partnerName.ta} நட்சத்திரம்) நட்சத்திரத்திலும், ${partnerName.ta} இவர் நட்சத்திரத்திலும் — இக்காலம் ${partnerName.ta} பலன்களையும் வழங்கும். ${npv.effect.ta}`,
          },
          basis: `mutual star-lord exchange: ${npv.stars.map((s) => `${s.planet} in ${s.nakshatraName.en}`).join(', ')} (${npv.kind})`,
        });
      }

      const nSuffix = neutralizedRole ? { en: ', neutralized — good results', ta: ' நிவர்த்தி — நற்பலன்' } : { en: '', ta: '' };
      const roleSuffixEn = maraka && badhaka ? ` (maraka & badhaka lord${nSuffix.en})` : maraka ? ` (maraka lord${nSuffix.en})` : badhaka ? ` (badhaka lord${nSuffix.en})` : '';
      const roleSuffixTa = maraka && badhaka ? ` (மாரக & பாதகாதிபதி${nSuffix.ta})` : maraka ? ` (மாரகாதிபதி${nSuffix.ta})` : badhaka ? ` (பாதகாதிபதி${nSuffix.ta})` : '';

      out.push({
        mahadasa: maha.lord,
        mahadasaName: PLANET_NAMES[maha.lord],
        bhukti: bhukti.lord,
        bhuktiName,
        startIso: bhukti.start.toISOString(),
        endIso: bhukti.end.toISOString(),
        ageAtStart: (bhukti.start.getTime() - birth) / YEAR_MS,
        ageAtEnd: (bhukti.end.getTime() - birth) / YEAR_MS,
        tone,
        polarity,
        marakaLord: maraka,
        badhakaLord: badhaka,
        roleNeutralized: neutralizedRole,
        // The tone's arithmetic, in tone points: 45% mahadasa lord + the
        // bhukti lord's school-rule components at 55%.
        calc: [
          {
            label: {
              en: `${PLANET_NAMES[maha.lord].en.split(' ')[0]} mahadasa lord quality ${(qm * 100).toFixed(0)}% × 45%`,
              ta: `${PLANET_NAMES[maha.lord].ta} மகாதசை அதிபதி தரம் ${(qm * 100).toFixed(0)}% × 45%`,
            },
            points: Math.round(qm * 45 * 10) / 10,
          },
          ...lordQualityBreakdown(h, bhukti.lord).components.map((c) => ({
            label: {
              en: `${PLANET_NAMES[bhukti.lord].en.split(' ')[0]} bhukti: ${c.label.en}`,
              ta: `${PLANET_NAMES[bhukti.lord].ta} புத்தி: ${c.label.ta}`,
            },
            points: Math.round(c.value * 55 * 10) / 10,
          })),
        ],
        headline: {
          en: HEADLINES[polarity].en + roleSuffixEn,
          ta: HEADLINES[polarity].ta + roleSuffixTa,
        },
        notes,
        antaras: antarasOf(bhukti).map((a) => {
          const qa = quality(a.lord);
          const aMaraka = roles.maraka.has(a.lord);
          const aBadhaka = a.lord === roles.badhaka;
          return {
            lord: a.lord,
            lordName: PLANET_NAMES[a.lord],
            startIso: a.start.toISOString(),
            endIso: a.end.toISOString(),
            tone: Math.round(clamp(qm * 0.3 + qb * 0.3 + qa * 0.4, 0, 1) * 100),
            maraka: aMaraka,
            badhaka: aBadhaka,
            neutralized: (aMaraka || aBadhaka) && roles.neutralized.has(a.lord),
          };
        }),
      });
    }
  }
  return out;
}
