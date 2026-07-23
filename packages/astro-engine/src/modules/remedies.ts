/**
 * Temple remedies (pariharam): deterministic mapping from computed
 * afflictions — weak grahas, doshas, dasa lords — to the traditional Tamil
 * remedy system: Navagraha sthalams, deities, mantras, gemstones, fasting,
 * charity and colours. Selection logic is rule-based and explained; the data
 * is the classical Kaveri-delta Navagraha temple circuit.
 */
import { PLANET_NAMES } from '../core/constants.js';
import type { Explanation, GrahaId, LocalizedName } from '../core/types.js';

export interface GrahaRemedy {
  graha: GrahaId;
  temple: { name: LocalizedName; place: string };
  deity: LocalizedName;
  /** Graha gayatri / traditional japa mantra (transliteration + Tamil). */
  mantra: { text: string; ta: string };
  gemstone: { name: LocalizedName; caution: string };
  color: LocalizedName;
  fastingDay: LocalizedName;
  charity: string[];
  grain: string;
}

export const GRAHA_REMEDIES: Record<GrahaId, GrahaRemedy> = {
  sun: {
    graha: 'sun',
    temple: { name: { en: 'Suryanar Kovil', ta: 'சூரியனார் கோவில்' }, place: 'Near Kumbakonam, Thanjavur district' },
    deity: { en: 'Suryan (Surya Bhagavan)', ta: 'சூரிய பகவான்' },
    mantra: { text: 'Om Hraam Hreem Hraum Sah Suryaya Namaha', ta: 'ஓம் ஹ்ராம் ஹ்ரீம் ஹ்ரௌம் ஸஹ சூர்யாய நமஹ' },
    gemstone: { name: { en: 'Ruby (Manikkam)', ta: 'மாணிக்கம்' }, caution: 'Wear only after the Sun is confirmed a functional benefic for the lagna.' },
    color: { en: 'Copper red / saffron', ta: 'செம்பு சிவப்பு' },
    fastingDay: { en: 'Sunday', ta: 'ஞாயிறு' },
    charity: ['wheat', 'jaggery', 'copper', 'red cloth'],
    grain: 'wheat (கோதுமை)',
  },
  moon: {
    graha: 'moon',
    temple: { name: { en: 'Thingalur Kailasanathar Temple', ta: 'திங்களூர்' }, place: 'Thingalur, near Thiruvaiyaru' },
    deity: { en: 'Chandran (Soma)', ta: 'சந்திர பகவான்' },
    mantra: { text: 'Om Shraam Shreem Shraum Sah Chandraya Namaha', ta: 'ஓம் ஶ்ராம் ஶ்ரீம் ஶ்ரௌம் ஸஹ சந்த்ராய நமஹ' },
    gemstone: { name: { en: 'Pearl (Muthu)', ta: 'முத்து' }, caution: 'Best for a waning or afflicted Moon; consult placement first.' },
    color: { en: 'White', ta: 'வெள்ளை' },
    fastingDay: { en: 'Monday', ta: 'திங்கள்' },
    charity: ['rice', 'milk', 'white cloth', 'silver'],
    grain: 'raw rice (பச்சரிசி)',
  },
  mars: {
    graha: 'mars',
    temple: { name: { en: 'Vaitheeswaran Kovil', ta: 'வைத்தீஸ்வரன் கோவில்' }, place: 'Near Sirkazhi, Mayiladuthurai district' },
    deity: { en: 'Sevvai (Angarakan)', ta: 'அங்காரக பகவான்' },
    mantra: { text: 'Om Kraam Kreem Kraum Sah Bhaumaya Namaha', ta: 'ஓம் க்ராம் க்ரீம் க்ரௌம் ஸஹ பௌமாய நமஹ' },
    gemstone: { name: { en: 'Red Coral (Pavalam)', ta: 'பவளம்' }, caution: 'Avoid when Mars is a functional malefic for the lagna (e.g. Mithunam/Kanni lagna).' },
    color: { en: 'Red', ta: 'சிவப்பு' },
    fastingDay: { en: 'Tuesday', ta: 'செவ்வாய்' },
    charity: ['toor dal', 'red cloth', 'land service', 'blood donation'],
    grain: 'toor dal (துவரம் பருப்பு)',
  },
  mercury: {
    graha: 'mercury',
    temple: { name: { en: 'Thiruvenkadu Swetharanyeswarar Temple', ta: 'திருவெண்காடு' }, place: 'Thiruvenkadu, Mayiladuthurai district' },
    deity: { en: 'Budhan', ta: 'புத பகவான்' },
    mantra: { text: 'Om Braam Breem Braum Sah Budhaya Namaha', ta: 'ஓம் ப்ராம் ப்ரீம் ப்ரௌம் ஸஹ புதாய நமஹ' },
    gemstone: { name: { en: 'Emerald (Maragatham)', ta: 'மரகதம்' }, caution: 'Strengthens intellect; avoid if Mercury lords adverse houses for the lagna.' },
    color: { en: 'Green', ta: 'பச்சை' },
    fastingDay: { en: 'Wednesday', ta: 'புதன்' },
    charity: ['moong dal', 'green vegetables', 'books for students'],
    grain: 'moong dal (பாசிப்பயறு)',
  },
  jupiter: {
    graha: 'jupiter',
    temple: { name: { en: 'Alangudi Apatsahayesvarar Temple', ta: 'ஆலங்குடி' }, place: 'Alangudi, Thiruvarur district' },
    deity: { en: 'Guru (Brihaspati)', ta: 'குரு பகவான்' },
    mantra: { text: 'Om Graam Greem Graum Sah Gurave Namaha', ta: 'ஓம் க்ராம் க்ரீம் க்ரௌம் ஸஹ குரவே நமஹ' },
    gemstone: { name: { en: 'Yellow Sapphire (Pushparagam)', ta: 'புஷ்பராகம்' }, caution: 'Generally safe for most lagnas; verify Jupiter\'s functional role first.' },
    color: { en: 'Yellow', ta: 'மஞ்சள்' },
    fastingDay: { en: 'Thursday', ta: 'வியாழன்' },
    charity: ['chana dal', 'turmeric', 'teaching/guru dakshina', 'yellow cloth'],
    grain: 'chana dal (கடலைப்பருப்பு)',
  },
  venus: {
    graha: 'venus',
    temple: { name: { en: 'Kanjanur Agneeswarar Temple', ta: 'கஞ்சனூர்' }, place: 'Kanjanur, near Suryanar Kovil' },
    deity: { en: 'Sukran', ta: 'சுக்கிர பகவான்' },
    mantra: { text: 'Om Draam Dreem Draum Sah Shukraya Namaha', ta: 'ஓம் த்ராம் த்ரீம் த்ரௌம் ஸஹ சுக்ராய நமஹ' },
    gemstone: { name: { en: 'Diamond (Vairam)', ta: 'வைரம்' }, caution: 'Avoid when Venus is combust or a functional malefic; white sapphire is a milder substitute.' },
    color: { en: 'White / cream', ta: 'வெண்மை' },
    fastingDay: { en: 'Friday', ta: 'வெள்ளி' },
    charity: ['rice with curd', 'white cloth', 'support for women\'s welfare'],
    grain: 'mochai (மொச்சை)',
  },
  saturn: {
    graha: 'saturn',
    temple: { name: { en: 'Thirunallar Dharbaranyeswarar Temple', ta: 'திருநள்ளாறு' }, place: 'Thirunallar, Karaikal' },
    deity: { en: 'Sani Bhagavan', ta: 'சனி பகவான்' },
    mantra: { text: 'Om Praam Preem Praum Sah Shanaischaraya Namaha', ta: 'ஓம் ப்ராம் ப்ரீம் ப்ரௌம் ஸஹ சனைச்சராய நமஹ' },
    gemstone: { name: { en: 'Blue Sapphire (Neelam)', ta: 'நீலம்' }, caution: 'The most reactive stone — wear only after a trial period and confirmation Saturn is a benefic (yogakaraka) for the lagna.' },
    color: { en: 'Black / dark blue', ta: 'கருப்பு / கரும் நீலம்' },
    fastingDay: { en: 'Saturday', ta: 'சனி' },
    charity: ['sesame (ellu)', 'black cloth', 'iron', 'feeding crows', 'oil lamp (ellu deepam)'],
    grain: 'sesame (எள்ளு)',
  },
  rahu: {
    graha: 'rahu',
    temple: { name: { en: 'Thirunageswaram Naganathaswamy Temple', ta: 'திருநாகேஸ்வரம்' }, place: 'Thirunageswaram, near Kumbakonam' },
    deity: { en: 'Rahu Bhagavan', ta: 'ராகு பகவான்' },
    mantra: { text: 'Om Bhraam Bhreem Bhraum Sah Rahave Namaha', ta: 'ஓம் ப்ராம் ப்ரீம் ப்ரௌம் ஸஹ ராஹவே நமஹ' },
    gemstone: { name: { en: 'Hessonite (Gomedhagam)', ta: 'கோமேதகம்' }, caution: 'Only under guidance; Rahu remedies favour worship and charity over gemstones.' },
    color: { en: 'Smoke grey', ta: 'புகை நிறம்' },
    fastingDay: { en: 'Saturday (Rahu kalam milk abhishekam)', ta: 'சனி' },
    charity: ['urad dal', 'blue/black cloth', 'blankets to the needy'],
    grain: 'urad dal (உளுந்து)',
  },
  ketu: {
    graha: 'ketu',
    temple: { name: { en: 'Keezhperumpallam Naganathar Temple', ta: 'கீழ்ப்பெரும்பள்ளம்' }, place: 'Keezhperumpallam, Mayiladuthurai district' },
    deity: { en: 'Ketu Bhagavan', ta: 'கேது பகவான்' },
    mantra: { text: 'Om Sraam Sreem Sraum Sah Ketave Namaha', ta: 'ஓம் ஸ்ராம் ஸ்ரீம் ஸ்ரௌம் ஸஹ கேதவே நமஹ' },
    gemstone: { name: { en: "Cat's Eye (Vaiduryam)", ta: 'வைடூரியம்' }, caution: 'Only under guidance; Ketu responds best to spiritual practice.' },
    color: { en: 'Multi-hued / brindled', ta: 'கலவை நிறம்' },
    fastingDay: { en: 'Tuesday', ta: 'செவ்வாய்' },
    charity: ['horse gram', 'multi-coloured cloth', 'feeding dogs', 'flag donation'],
    grain: 'horse gram (கொள்ளு)',
  },
};

/** Dosha-specific pariharam pointers. */
export const DOSHA_REMEDIES: Record<string, { en: string; ta: string; temples: string[] }> = {
  chevvai: {
    en: 'Chevvai dosha pariharam: worship at Vaitheeswaran Kovil or Kunnathur; Sevvai homam; Tuesday fasting; Kumbha vivaham where traditionally advised.',
    ta: 'செவ்வாய் தோஷ பரிகாரம்: வைத்தீஸ்வரன் கோவில் வழிபாடு, செவ்வாய் ஹோமம், செவ்வாய்க்கிழமை விரதம்.',
    temples: ['Vaitheeswaran Kovil', 'Kunnathur Sri Vatuka Bhairavar'],
  },
  kalasarpa: {
    en: 'Kala Sarpa pariharam: Rahu-Ketu pooja at Srikalahasti; combined worship at Thirunageswaram and Keezhperumpallam; Naga pratishta.',
    ta: 'கால சர்ப்ப தோஷ பரிகாரம்: ஸ்ரீகாளஹஸ்தி ராகு-கேது பூஜை, திருநாகேஸ்வரம் மற்றும் கீழ்ப்பெரும்பள்ளம் வழிபாடு.',
    temples: ['Srikalahasti', 'Thirunageswaram', 'Keezhperumpallam'],
  },
  naga: {
    en: 'Naga dosha pariharam: Naga pooja at Nagercoil Nagaraja temple or Thirunageswaram; milk abhishekam during Rahu kalam.',
    ta: 'நாக தோஷ பரிகாரம்: நாகர்கோவில் நாகராஜா கோவில் அல்லது திருநாகேஸ்வரத்தில் நாக பூஜை.',
    temples: ['Nagercoil Nagaraja Temple', 'Thirunageswaram'],
  },
  pitru: {
    en: 'Pitru dosha pariharam: tarpanam at Rameswaram Agni Theertham; Amavasai tharpanam; anna dhanam in ancestors\' name.',
    ta: 'பித்ரு தோஷ பரிகாரம்: ராமேஸ்வரம் அக்னி தீர்த்தத்தில் தர்ப்பணம், அமாவாசை தர்ப்பணம், அன்னதானம்.',
    temples: ['Rameswaram', 'Thilatharpanapuri (Koothanur)'],
  },
  guru_chandala: {
    en: 'Guru Chandala pariharam: Guru worship at Alangudi on Thursdays; feed teachers/students; recite Guru stotram.',
    ta: 'குரு சண்டாள பரிகாரம்: வியாழக்கிழமை ஆலங்குடி குரு வழிபாடு.',
    temples: ['Alangudi'],
  },
  shrapit: {
    en: 'Shrapit pariharam: Sani-Rahu shanti; Thirunallar worship followed by Thirunageswaram; ellu deepam on Saturdays.',
    ta: 'ஷ்ராபித் தோஷ பரிகாரம்: திருநள்ளாறு மற்றும் திருநாகேஸ்வரம் வழிபாடு, சனிக்கிழமை எள்ளு தீபம்.',
    temples: ['Thirunallar', 'Thirunageswaram'],
  },
  surya_grahan: {
    en: 'Grahan dosha pariharam: Surya namaskaram; Aditya Hrudayam recitation; grahan-day snana and danam.',
    ta: 'கிரகண தோஷ பரிகாரம்: சூரிய நமஸ்காரம், ஆதித்ய ஹ்ருதயம் பாராயணம்.',
    temples: ['Suryanar Kovil'],
  },
  chandra_grahan: {
    en: 'Grahan dosha pariharam: Chandra shanti at Thingalur; Monday white-food danam; Shiva abhishekam.',
    ta: 'சந்திர கிரகண தோஷ பரிகாரம்: திங்களூர் சந்திர சாந்தி.',
    temples: ['Thingalur'],
  },
  angarak: {
    en: 'Angarak pariharam: Angaraka homam at Vaitheeswaran Kovil; Hanuman worship on Tuesdays.',
    ta: 'அங்காரக தோஷ பரிகாரம்: வைத்தீஸ்வரன் கோவில் அங்காரக ஹோமம்.',
    temples: ['Vaitheeswaran Kovil'],
  },
  kemadruma: {
    en: 'Kemadruma pariharam: Chandra worship at Thingalur; Somavara vratham; white charity on Mondays.',
    ta: 'கேமத்ரும பரிகாரம்: திங்களூர் வழிபாடு, திங்கள் விரதம்.',
    temples: ['Thingalur'],
  },
};

export interface RemedyRecommendation {
  target: string;
  targetType: 'graha' | 'dosha';
  priority: number;
  remedy: GrahaRemedy | (typeof DOSHA_REMEDIES)[string];
  why: string;
  explanation: Explanation;
}

/**
 * Build a prioritised remedy list from computed afflictions.
 * @param weakPlanets grahas scoring low in the strength module (score < 45)
 * @param doshaKeys   remedyKeys of PRESENT doshas
 * @param dasaLord    current mahadasa lord (its remedies get a priority boost)
 */
export function remediesFor(input: {
  weakPlanets: GrahaId[];
  doshaKeys: string[];
  dasaLord?: GrahaId;
}): RemedyRecommendation[] {
  const out: RemedyRecommendation[] = [];
  const seenGraha = new Set<GrahaId>();

  for (const key of input.doshaKeys) {
    const dr = DOSHA_REMEDIES[key];
    if (!dr) continue;
    out.push({
      target: key,
      targetType: 'dosha',
      priority: 90,
      remedy: dr,
      why: `The ${key} dosha is present in the chart; its classical pariharam addresses it directly.`,
      explanation: {
        method: 'Dosha key mapped to its traditional Tamil pariharam (temple circuit + observances).',
        meaning: dr.en,
        factors: [`dosha: ${key}`, ...dr.temples.map((t) => `temple: ${t}`)],
        confidence: 0.85,
      },
    });
  }

  for (const g of input.weakPlanets) {
    if (seenGraha.has(g)) continue;
    seenGraha.add(g);
    const boost = input.dasaLord === g ? 15 : 0;
    out.push({
      target: g,
      targetType: 'graha',
      priority: 60 + boost,
      remedy: GRAHA_REMEDIES[g],
      why: `${PLANET_NAMES[g].en} is weak in this chart${input.dasaLord === g ? ' AND rules the running mahadasa — strengthening it matters most now' : ''}.`,
      explanation: {
        method: 'Weak grahas (strength score < 45) mapped to their Navagraha sthalam, mantra, fasting day and charity. '
          + 'Gemstones carry a functional-benefic caution — they amplify a planet, so only chart-friendly planets should be amplified.',
        meaning: `Strengthen ${PLANET_NAMES[g].en} through worship at ${GRAHA_REMEDIES[g].temple.name.en}, `
          + `${GRAHA_REMEDIES[g].fastingDay.en} observance and charity of ${GRAHA_REMEDIES[g].charity[0]}.`,
        factors: [`weak graha: ${g}`, input.dasaLord === g ? 'current dasa lord' : 'not the dasa lord'],
        confidence: 0.8,
      },
    });
  }

  if (input.dasaLord && !seenGraha.has(input.dasaLord)) {
    out.push({
      target: input.dasaLord,
      targetType: 'graha',
      priority: 50,
      remedy: GRAHA_REMEDIES[input.dasaLord],
      why: `${PLANET_NAMES[input.dasaLord].en} rules the running mahadasa; honouring the period lord is traditional even when strong.`,
      explanation: {
        method: 'The running mahadasa lord is always included at moderate priority.',
        meaning: `Regular worship of ${PLANET_NAMES[input.dasaLord].en} smooths the current dasa.`,
        factors: [`dasa lord: ${input.dasaLord}`],
        confidence: 0.75,
      },
    });
  }

  return out.sort((a, b) => b.priority - a.priority);
}
