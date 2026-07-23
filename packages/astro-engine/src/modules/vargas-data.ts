/**
 * Static tables for the shodasavarga — the 16 divisional charts of BPHS.
 * Tamil + English names, significations, and the classical division rules
 * (as human-readable strings; the arithmetic lives in vargas.ts).
 */
import type { LocalizedName, VargaId } from '../core/types.js';

export interface VargaInfo {
  id: VargaId;
  /** Number of divisions per rasi (D30's five bands are unequal in width). */
  divisor: number;
  name: LocalizedName;
  signification: LocalizedName;
  /** Human description of the classical division arithmetic (BPHS ch. 6). */
  rule: string;
}

/** The 16 vargas in canonical BPHS order. */
export const VARGA_IDS: readonly VargaId[] = [
  'D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12',
  'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60',
] as const;

export const VARGA_INFO: Record<VargaId, VargaInfo> = {
  D1: {
    id: 'D1', divisor: 1,
    name: { en: 'Rasi (D1)', ta: 'ராசி' },
    signification: {
      en: 'Body, physique, character and the overall pattern of life',
      ta: 'உடல், குணம், ஒட்டுமொத்த வாழ்க்கை',
    },
    rule: 'The rasi chart itself: sign = floor(longitude / 30); no further division.',
  },
  D2: {
    id: 'D2', divisor: 2,
    name: { en: 'Hora (D2)', ta: 'ஓரை' },
    signification: {
      en: 'Wealth, sustenance and family resources',
      ta: 'செல்வம், குடும்ப வளம்',
    },
    rule: 'Each rasi splits into two 15° horas. In ODD rasis the first hora is the '
      + "Sun's (Simmam) and the second the Moon's (Kadagam); EVEN rasis reverse the order. "
      + 'Degrees within the hora are mapped x2 into 30°.',
  },
  D3: {
    id: 'D3', divisor: 3,
    name: { en: 'Drekkana (D3)', ta: 'திரேக்காணம்' },
    signification: {
      en: 'Siblings, courage and initiative',
      ta: 'உடன்பிறப்புகள், தைரியம்',
    },
    rule: 'Three 10° drekkanas: part i (0..2) falls in the rasi itself, its 5th and '
      + 'its 9th (target = rasi + 4i).',
  },
  D4: {
    id: 'D4', divisor: 4,
    name: { en: 'Chaturthamsa (D4)', ta: 'சதுர்த்தாம்சம்' },
    signification: {
      en: 'Fortune, fixed property, home and landed assets',
      ta: 'சொத்து, வீடு, அதிர்ஷ்டம்',
    },
    rule: "Four 7°30' parts: part i falls in the kendras from the sign (target = rasi + 3i).",
  },
  D7: {
    id: 'D7', divisor: 7,
    name: { en: 'Saptamsa (D7)', ta: 'சப்தாம்சம்' },
    signification: {
      en: 'Children, progeny and creative continuity',
      ta: 'குழந்தைகள், சந்ததி',
    },
    rule: "Seven parts of 4°17'8.57\": ODD rasis count from the sign itself, "
      + 'EVEN rasis from their 7th.',
  },
  D9: {
    id: 'D9', divisor: 9,
    name: { en: 'Navamsa (D9)', ta: 'நவாம்சம்' },
    signification: {
      en: 'Marriage, spouse, dharma and the intrinsic strength of planets',
      ta: 'திருமணம், தர்மம், கிரக பலம்',
    },
    rule: "Nine navamsas of 3°20': chara rasis count from themselves, sthira from their 9th, "
      + 'ubhaya from their 5th — equivalently by element: fire from Mesham, earth from '
      + 'Magaram, air from Thulam, water from Kadagam.',
  },
  D10: {
    id: 'D10', divisor: 10,
    name: { en: 'Dasamsa (D10)', ta: 'தசாம்சம்' },
    signification: {
      en: 'Career, profession, power and public standing',
      ta: 'தொழில், பதவி, சமூக அந்தஸ்து',
    },
    rule: 'Ten 3° parts: ODD rasis count from the sign itself, EVEN rasis from their 9th.',
  },
  D12: {
    id: 'D12', divisor: 12,
    name: { en: 'Dwadasamsa (D12)', ta: 'துவாதசாம்சம்' },
    signification: {
      en: 'Parents and ancestral lineage',
      ta: 'பெற்றோர், முன்னோர் பரம்பரை',
    },
    rule: "Twelve 2°30' parts, always counted from the sign itself (target = rasi + i).",
  },
  D16: {
    id: 'D16', divisor: 16,
    name: { en: 'Shodasamsa (D16)', ta: 'ஷோடசாம்சம்' },
    signification: {
      en: 'Vehicles, conveyances, comforts and discomforts',
      ta: 'வாகனங்கள், சுக துக்கங்கள்',
    },
    rule: "Sixteen parts of 1°52'30\": chara rasis count from Mesham, sthira from Simmam, "
      + 'ubhaya from Dhanusu.',
  },
  D20: {
    id: 'D20', divisor: 20,
    name: { en: 'Vimsamsa (D20)', ta: 'விம்சாம்சம்' },
    signification: {
      en: 'Spiritual progress, worship and upasana',
      ta: 'ஆன்மீக முன்னேற்றம், வழிபாடு',
    },
    rule: "Twenty 1°30' parts: chara rasis count from Mesham, sthira from Dhanusu, "
      + 'ubhaya from Simmam.',
  },
  D24: {
    id: 'D24', divisor: 24,
    name: { en: 'Chaturvimsamsa (D24)', ta: 'சதுர்விம்சாம்சம்' },
    signification: {
      en: 'Education, learning and knowledge',
      ta: 'கல்வி, அறிவு',
    },
    rule: "Twenty-four 1°15' parts: ODD rasis count from Simmam, EVEN rasis from Kadagam.",
  },
  D27: {
    id: 'D27', divisor: 27,
    name: { en: 'Bhamsa / Nakshatramsa (D27)', ta: 'பாம்சம் (நட்சத்திராம்சம்)' },
    signification: {
      en: 'Strengths and weaknesses, general vitality',
      ta: 'பலம், பலவீனம்',
    },
    rule: "Twenty-seven parts of 1°6'40\": fiery rasis count from Mesham, earthy from "
      + 'Kadagam, airy from Thulam, watery from Magaram.',
  },
  D30: {
    id: 'D30', divisor: 5,
    name: { en: 'Trimsamsa (D30)', ta: 'திரிம்சாம்சம்' },
    signification: {
      en: 'Misfortunes, evils and inherent afflictions',
      ta: 'துன்பங்கள், தீமைகள்',
    },
    rule: 'Five UNEQUAL bands. ODD rasis: 0-5° Mars (Mesham), 5-10° Saturn (Kumbam), '
      + '10-18° Jupiter (Dhanusu), 18-25° Mercury (Mithunam), 25-30° Venus (Thulam). '
      + 'EVEN rasis: 0-5° Venus (Rishabam), 5-12° Mercury (Kanni), 12-20° Jupiter (Meenam), '
      + '20-25° Saturn (Magaram), 25-30° Mars (Viruchigam). Degrees within a band are '
      + 'scaled to a full 30° sign.',
  },
  D40: {
    id: 'D40', divisor: 40,
    name: { en: 'Khavedamsa (D40)', ta: 'கவேதாம்சம்' },
    signification: {
      en: 'Auspicious and inauspicious effects of the maternal lineage',
      ta: 'தாய்வழி பாரம்பரிய பலன்கள்',
    },
    rule: "Forty 0°45' parts: ODD rasis count from Mesham, EVEN rasis from Thulam.",
  },
  D45: {
    id: 'D45', divisor: 45,
    name: { en: 'Akshavedamsa (D45)', ta: 'அட்சவேதாம்சம்' },
    signification: {
      en: 'Character and effects of the paternal lineage',
      ta: 'தந்தைவழி பாரம்பரியம், ஒழுக்கம்',
    },
    rule: "Forty-five 0°40' parts: chara rasis count from Mesham, sthira from Simmam, "
      + 'ubhaya from Dhanusu.',
  },
  D60: {
    id: 'D60', divisor: 60,
    name: { en: 'Shashtiamsa (D60)', ta: 'ஷஷ்டியாம்சம்' },
    signification: {
      en: 'Past-life karma and the totality of all effects',
      ta: 'முற்பிறவி கர்மா, ஒட்டுமொத்த பலன்கள்',
    },
    rule: "Sixty 0°30' parts counted from the sign itself: "
      + 'varga sign = (rasi + floor(degrees x 2)) mod 12.',
  },
};
