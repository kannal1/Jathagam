/**
 * Core shared types for the Jothidam astrology engine.
 *
 * Conventions:
 *  - All longitudes are in degrees [0, 360).
 *  - "tropical" = measured from the true equinox of date (sayana).
 *  - "sidereal" = tropical minus ayanamsa (nirayana).
 *  - Rasi indices are 0-based: 0 = Mesham (Aries) ... 11 = Meenam (Pisces).
 *  - Nakshatra indices are 0-based: 0 = Ashwini ... 26 = Revati.
 *  - House indices are 1-based (1 = lagna bhava ... 12).
 *  - East longitude and north latitude are positive.
 */

export type PlanetId =
  | 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn'
  | 'rahu' | 'ketu' | 'uranus' | 'neptune' | 'pluto';

/** The nine grahas used by classical rules (outer planets excluded). */
export type GrahaId = Exclude<PlanetId, 'uranus' | 'neptune' | 'pluto'>;

export type AyanamsaSystem = 'lahiri' | 'krishnamurti' | 'raman' | 'true_chitrapaksha';

export type NodeType = 'true' | 'mean';

export interface GeoPlace {
  name?: string;
  /** Degrees, north positive. */
  latitude: number;
  /** Degrees, east positive. */
  longitude: number;
  /** IANA timezone, e.g. "Asia/Kolkata". Resolved from lat/lon when omitted. */
  timezone?: string;
  /** Metres above sea level (used for rise/set refinement). */
  elevation?: number;
}

export interface BirthInput {
  /** Proleptic Gregorian calendar date in the local civil timezone. */
  year: number;
  month: number; // 1-12
  day: number;   // 1-31
  hour: number;  // 0-23 local civil time
  minute: number;
  second?: number;
  place: GeoPlace;
}

export interface EngineOptions {
  ayanamsa?: AyanamsaSystem;   // default 'lahiri'
  nodeType?: NodeType;         // default 'true'
}

export interface TimeContext {
  /** Instant of the event in UTC. */
  utcDate: Date;
  /** Julian Day (UT). */
  julianDayUt: number;
  /** Julian Day (TT, i.e. with delta-T applied). */
  julianDayTt: number;
  /** Greenwich apparent sidereal time, hours [0,24). */
  gastHours: number;
  /** Local apparent sidereal time in degrees [0,360) (a.k.a. RAMC). */
  lstDegrees: number;
  /** Resolved IANA timezone actually used. */
  timezone: string;
  /** UTC offset that applied at that instant, in minutes. */
  utcOffsetMinutes: number;
  /** Local civil ISO string of the event. */
  localIso: string;
  /** Ayanamsa value in degrees at this instant. */
  ayanamsaDegrees: number;
  ayanamsaSystem: AyanamsaSystem;
}

export interface NakshatraPosition {
  /** 0..26 */
  index: number;
  /** 1..4 */
  pada: number;
  /** Vimshottari lord of the nakshatra. */
  lord: GrahaId;
  /** Fraction [0,1) of the nakshatra already traversed. */
  fraction: number;
}

export interface PlanetPosition {
  id: PlanetId;
  /** Apparent geocentric ecliptic longitude, true equinox of date. */
  tropicalLongitude: number;
  /** tropicalLongitude - ayanamsa, normalised to [0,360). */
  siderealLongitude: number;
  /** Apparent geocentric ecliptic latitude, degrees. */
  latitude: number;
  /** Geocentric distance, AU (0 for Rahu/Ketu). */
  distanceAu: number;
  /** d(longitude)/dt in degrees per day; negative when retrograde. */
  speed: number;
  retrograde: boolean;
  /** 0..11 from sidereal longitude. */
  rasi: number;
  /** Degrees into the rasi [0,30). */
  degreesInRasi: number;
  nakshatra: NakshatraPosition;
}

export interface AscendantPosition {
  tropicalLongitude: number;
  siderealLongitude: number;
  rasi: number;
  degreesInRasi: number;
  nakshatra: NakshatraPosition;
  /** Midheaven (10th house cusp), sidereal. */
  mcSidereal: number;
  mcTropical: number;
}

/** A rasi chart: planets placed in whole signs relative to lagna. */
export interface RasiChart {
  ascendant: AscendantPosition;
  planets: PlanetPosition[];
  /** rasi index -> planet ids occupying it (includes 'lagna' handling separately). */
  occupants: Record<number, PlanetId[]>;
}

export type VargaId =
  | 'D1' | 'D2' | 'D3' | 'D4' | 'D7' | 'D9' | 'D10' | 'D12'
  | 'D16' | 'D20' | 'D24' | 'D27' | 'D30' | 'D40' | 'D45' | 'D60';

export interface VargaPlacement {
  rasi: number;
  /** Longitude mapped into the varga sign, [0,30). */
  degreesInRasi: number;
}

export interface DivisionalChart {
  varga: VargaId;
  /** Human meaning of the varga, e.g. D9 = marriage/dharma. */
  signification: string;
  ascendant: VargaPlacement;
  planets: Record<PlanetId, VargaPlacement>;
  occupants: Record<number, PlanetId[]>;
}

/** Uniform wrapper: every computed result can explain itself. */
export interface Explanation {
  /** How the value was computed (method, formula, inputs). */
  method: string;
  /** What the result means in traditional interpretation. */
  meaning: string;
  /** Which factors (planets/houses/aspects) drove the result. */
  factors: string[];
  /** 0..1 confidence in the interpretation (calculations themselves are exact). */
  confidence: number;
}

export interface Explained<T> {
  value: T;
  explanation: Explanation;
}

export type Language = 'en' | 'ta';

export interface LocalizedName {
  en: string;
  ta: string;
}
