/**
 * Bundled offline geocoding dataset: Tamil Nadu district centres, major Indian
 * cities, and world cities with significant Tamil diaspora. Coordinates are
 * city-centre approximations (±0.05°, entirely adequate for lagna computation —
 * 0.05° of longitude shifts the ascendant by well under 0.05°).
 *
 * Used as the first-tier resolver; the /api/geocode route falls back to
 * OpenStreetMap Nominatim for anything not found here. Timezones are resolved
 * from coordinates via tz-lookup, so no tz field is stored.
 */
export interface CityRecord {
  name: string;
  ta?: string;
  state?: string;
  country: string;
  latitude: number;
  longitude: number;
}

export const CITIES: CityRecord[] = [
  // ---- Tamil Nadu ----
  { name: 'Chennai', ta: 'சென்னை', state: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707 },
  { name: 'Coimbatore', ta: 'கோயம்புத்தூர்', state: 'Tamil Nadu', country: 'India', latitude: 11.0168, longitude: 76.9558 },
  { name: 'Madurai', ta: 'மதுரை', state: 'Tamil Nadu', country: 'India', latitude: 9.9252, longitude: 78.1198 },
  { name: 'Tiruchirappalli', ta: 'திருச்சிராப்பள்ளி', state: 'Tamil Nadu', country: 'India', latitude: 10.7905, longitude: 78.7047 },
  { name: 'Salem', ta: 'சேலம்', state: 'Tamil Nadu', country: 'India', latitude: 11.6643, longitude: 78.146 },
  { name: 'Tirunelveli', ta: 'திருநெல்வேலி', state: 'Tamil Nadu', country: 'India', latitude: 8.7139, longitude: 77.7567 },
  { name: 'Tiruppur', ta: 'திருப்பூர்', state: 'Tamil Nadu', country: 'India', latitude: 11.1085, longitude: 77.3411 },
  { name: 'Vellore', ta: 'வேலூர்', state: 'Tamil Nadu', country: 'India', latitude: 12.9165, longitude: 79.1325 },
  { name: 'Erode', ta: 'ஈரோடு', state: 'Tamil Nadu', country: 'India', latitude: 11.341, longitude: 77.7172 },
  { name: 'Thoothukudi', ta: 'தூத்துக்குடி', state: 'Tamil Nadu', country: 'India', latitude: 8.7642, longitude: 78.1348 },
  { name: 'Thanjavur', ta: 'தஞ்சாவூர்', state: 'Tamil Nadu', country: 'India', latitude: 10.787, longitude: 79.1378 },
  { name: 'Dindigul', ta: 'திண்டுக்கல்', state: 'Tamil Nadu', country: 'India', latitude: 10.3624, longitude: 77.9695 },
  { name: 'Kanchipuram', ta: 'காஞ்சிபுரம்', state: 'Tamil Nadu', country: 'India', latitude: 12.8342, longitude: 79.7036 },
  { name: 'Cuddalore', ta: 'கடலூர்', state: 'Tamil Nadu', country: 'India', latitude: 11.748, longitude: 79.7714 },
  { name: 'Karur', ta: 'கரூர்', state: 'Tamil Nadu', country: 'India', latitude: 10.9601, longitude: 78.0766 },
  { name: 'Nagercoil', ta: 'நாகர்கோவில்', state: 'Tamil Nadu', country: 'India', latitude: 8.1833, longitude: 77.4119 },
  { name: 'Kumbakonam', ta: 'கும்பகோணம்', state: 'Tamil Nadu', country: 'India', latitude: 10.9617, longitude: 79.3881 },
  { name: 'Tiruvannamalai', ta: 'திருவண்ணாமலை', state: 'Tamil Nadu', country: 'India', latitude: 12.2253, longitude: 79.0747 },
  { name: 'Pollachi', ta: 'பொள்ளாச்சி', state: 'Tamil Nadu', country: 'India', latitude: 10.6583, longitude: 77.0081 },
  { name: 'Rajapalayam', ta: 'ராஜபாளையம்', state: 'Tamil Nadu', country: 'India', latitude: 9.4533, longitude: 77.5535 },
  { name: 'Sivakasi', ta: 'சிவகாசி', state: 'Tamil Nadu', country: 'India', latitude: 9.4491, longitude: 77.798 },
  { name: 'Pudukkottai', ta: 'புதுக்கோட்டை', state: 'Tamil Nadu', country: 'India', latitude: 10.3813, longitude: 78.8214 },
  { name: 'Hosur', ta: 'ஓசூர்', state: 'Tamil Nadu', country: 'India', latitude: 12.7409, longitude: 77.8253 },
  { name: 'Ambur', ta: 'ஆம்பூர்', state: 'Tamil Nadu', country: 'India', latitude: 12.7904, longitude: 78.7165 },
  { name: 'Karaikudi', ta: 'காரைக்குடி', state: 'Tamil Nadu', country: 'India', latitude: 10.0735, longitude: 78.7732 },
  { name: 'Neyveli', ta: 'நெய்வேலி', state: 'Tamil Nadu', country: 'India', latitude: 11.5433, longitude: 79.4839 },
  { name: 'Nagapattinam', ta: 'நாகப்பட்டினம்', state: 'Tamil Nadu', country: 'India', latitude: 10.7672, longitude: 79.8449 },
  { name: 'Viluppuram', ta: 'விழுப்புரம்', state: 'Tamil Nadu', country: 'India', latitude: 11.9401, longitude: 79.4861 },
  { name: 'Tiruvallur', ta: 'திருவள்ளூர்', state: 'Tamil Nadu', country: 'India', latitude: 13.1231, longitude: 79.9120 },
  { name: 'Ramanathapuram', ta: 'ராமநாதபுரம்', state: 'Tamil Nadu', country: 'India', latitude: 9.3639, longitude: 78.8395 },
  { name: 'Virudhunagar', ta: 'விருதுநகர்', state: 'Tamil Nadu', country: 'India', latitude: 9.568, longitude: 77.9624 },
  { name: 'Krishnagiri', ta: 'கிருஷ்ணகிரி', state: 'Tamil Nadu', country: 'India', latitude: 12.5186, longitude: 78.2137 },
  { name: 'Namakkal', ta: 'நாமக்கல்', state: 'Tamil Nadu', country: 'India', latitude: 11.2189, longitude: 78.1674 },
  { name: 'Dharmapuri', ta: 'தர்மபுரி', state: 'Tamil Nadu', country: 'India', latitude: 12.121, longitude: 78.1582 },
  { name: 'Theni', ta: 'தேனி', state: 'Tamil Nadu', country: 'India', latitude: 10.0104, longitude: 77.4768 },
  { name: 'Sivaganga', ta: 'சிவகங்கை', state: 'Tamil Nadu', country: 'India', latitude: 9.8433, longitude: 78.4809 },
  { name: 'Ariyalur', ta: 'அரியலூர்', state: 'Tamil Nadu', country: 'India', latitude: 11.14, longitude: 79.0786 },
  { name: 'Perambalur', ta: 'பெரம்பலூர்', state: 'Tamil Nadu', country: 'India', latitude: 11.2342, longitude: 78.8807 },
  { name: 'Tiruvarur', ta: 'திருவாரூர்', state: 'Tamil Nadu', country: 'India', latitude: 10.7726, longitude: 79.6368 },
  { name: 'Mayiladuthurai', ta: 'மயிலாடுதுறை', state: 'Tamil Nadu', country: 'India', latitude: 11.1035, longitude: 79.655 },
  { name: 'Tenkasi', ta: 'தென்காசி', state: 'Tamil Nadu', country: 'India', latitude: 8.9598, longitude: 77.3161 },
  { name: 'Kallakurichi', ta: 'கள்ளக்குறிச்சி', state: 'Tamil Nadu', country: 'India', latitude: 11.7383, longitude: 78.9571 },
  { name: 'Ranipet', ta: 'ராணிப்பேட்டை', state: 'Tamil Nadu', country: 'India', latitude: 12.9277, longitude: 79.3193 },
  { name: 'Tirupattur', ta: 'திருப்பத்தூர்', state: 'Tamil Nadu', country: 'India', latitude: 12.4949, longitude: 78.5731 },
  { name: 'Chengalpattu', ta: 'செங்கல்பட்டு', state: 'Tamil Nadu', country: 'India', latitude: 12.6921, longitude: 79.9767 },
  { name: 'Udhagamandalam (Ooty)', ta: 'உதகமண்டலம்', state: 'Tamil Nadu', country: 'India', latitude: 11.4102, longitude: 76.695 },
  { name: 'Palani', ta: 'பழனி', state: 'Tamil Nadu', country: 'India', latitude: 10.4517, longitude: 77.5211 },
  { name: 'Rameswaram', ta: 'ராமேஸ்வரம்', state: 'Tamil Nadu', country: 'India', latitude: 9.2876, longitude: 79.3129 },
  { name: 'Kanyakumari', ta: 'கன்னியாகுமரி', state: 'Tamil Nadu', country: 'India', latitude: 8.0883, longitude: 77.5385 },
  { name: 'Chidambaram', ta: 'சிதம்பரம்', state: 'Tamil Nadu', country: 'India', latitude: 11.3992, longitude: 79.6912 },

  // ---- Puducherry & neighbours ----
  { name: 'Puducherry', ta: 'புதுச்சேரி', state: 'Puducherry', country: 'India', latitude: 11.9416, longitude: 79.8083 },
  { name: 'Karaikal', ta: 'காரைக்கால்', state: 'Puducherry', country: 'India', latitude: 10.9254, longitude: 79.838 },

  // ---- Major Indian cities ----
  { name: 'Bengaluru', ta: 'பெங்களூரு', state: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Mumbai', ta: 'மும்பை', state: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  { name: 'New Delhi', ta: 'புது தில்லி', state: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Kolkata', ta: 'கொல்கத்தா', state: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Hyderabad', ta: 'ஹைதராபாத்', state: 'Telangana', country: 'India', latitude: 17.385, longitude: 78.4867 },
  { name: 'Pune', ta: 'புனே', state: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567 },
  { name: 'Ahmedabad', state: 'Gujarat', country: 'India', latitude: 23.0225, longitude: 72.5714 },
  { name: 'Jaipur', state: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Lucknow', state: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462 },
  { name: 'Kochi', ta: 'கொச்சி', state: 'Kerala', country: 'India', latitude: 9.9312, longitude: 76.2673 },
  { name: 'Thiruvananthapuram', ta: 'திருவனந்தபுரம்', state: 'Kerala', country: 'India', latitude: 8.5241, longitude: 76.9366 },
  { name: 'Kozhikode', state: 'Kerala', country: 'India', latitude: 11.2588, longitude: 75.7804 },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', country: 'India', latitude: 17.6868, longitude: 83.2185 },
  { name: 'Vijayawada', state: 'Andhra Pradesh', country: 'India', latitude: 16.5062, longitude: 80.648 },
  { name: 'Tirupati', ta: 'திருப்பதி', state: 'Andhra Pradesh', country: 'India', latitude: 13.6288, longitude: 79.4192 },
  { name: 'Mysuru', ta: 'மைசூரு', state: 'Karnataka', country: 'India', latitude: 12.2958, longitude: 76.6394 },
  { name: 'Mangaluru', state: 'Karnataka', country: 'India', latitude: 12.9141, longitude: 74.856 },
  { name: 'Nagpur', state: 'Maharashtra', country: 'India', latitude: 21.1458, longitude: 79.0882 },
  { name: 'Bhopal', state: 'Madhya Pradesh', country: 'India', latitude: 23.2599, longitude: 77.4126 },
  { name: 'Indore', state: 'Madhya Pradesh', country: 'India', latitude: 22.7196, longitude: 75.8577 },
  { name: 'Patna', state: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376 },
  { name: 'Varanasi', state: 'Uttar Pradesh', country: 'India', latitude: 25.3176, longitude: 82.9739 },
  { name: 'Chandigarh', country: 'India', latitude: 30.7333, longitude: 76.7794 },
  { name: 'Guwahati', state: 'Assam', country: 'India', latitude: 26.1445, longitude: 91.7362 },
  { name: 'Bhubaneswar', state: 'Odisha', country: 'India', latitude: 20.2961, longitude: 85.8245 },
  { name: 'Surat', state: 'Gujarat', country: 'India', latitude: 21.1702, longitude: 72.8311 },
  { name: 'Kanpur', state: 'Uttar Pradesh', country: 'India', latitude: 26.4499, longitude: 80.3319 },
  { name: 'Amritsar', state: 'Punjab', country: 'India', latitude: 31.634, longitude: 74.8723 },
  { name: 'Madikeri', state: 'Karnataka', country: 'India', latitude: 12.4244, longitude: 75.7382 },
  { name: 'Hubballi', state: 'Karnataka', country: 'India', latitude: 15.3647, longitude: 75.124 },

  // ---- Sri Lanka ----
  { name: 'Colombo', ta: 'கொழும்பு', country: 'Sri Lanka', latitude: 6.9271, longitude: 79.8612 },
  { name: 'Jaffna', ta: 'யாழ்ப்பாணம்', country: 'Sri Lanka', latitude: 9.6615, longitude: 80.0255 },
  { name: 'Kandy', ta: 'கண்டி', country: 'Sri Lanka', latitude: 7.2906, longitude: 80.6337 },
  { name: 'Batticaloa', ta: 'மட்டக்களப்பு', country: 'Sri Lanka', latitude: 7.7102, longitude: 81.6924 },
  { name: 'Trincomalee', ta: 'திருகோணமலை', country: 'Sri Lanka', latitude: 8.5874, longitude: 81.2152 },

  // ---- World (Tamil diaspora + major hubs) ----
  { name: 'Singapore', ta: 'சிங்கப்பூர்', country: 'Singapore', latitude: 1.3521, longitude: 103.8198 },
  { name: 'Kuala Lumpur', ta: 'கோலாலம்பூர்', country: 'Malaysia', latitude: 3.139, longitude: 101.6869 },
  { name: 'Penang (George Town)', country: 'Malaysia', latitude: 5.4141, longitude: 100.3288 },
  { name: 'London', ta: 'லண்டன்', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278 },
  { name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522 },
  { name: 'Toronto', ta: 'டொராண்டோ', country: 'Canada', latitude: 43.6532, longitude: -79.3832 },
  { name: 'Vancouver', country: 'Canada', latitude: 49.2827, longitude: -123.1207 },
  { name: 'New York', ta: 'நியூயார்க்', country: 'United States', latitude: 40.7128, longitude: -74.006 },
  { name: 'San Francisco', country: 'United States', latitude: 37.7749, longitude: -122.4194 },
  { name: 'Los Angeles', country: 'United States', latitude: 34.0522, longitude: -118.2437 },
  { name: 'Chicago', country: 'United States', latitude: 41.8781, longitude: -87.6298 },
  { name: 'Dallas', country: 'United States', latitude: 32.7767, longitude: -96.797 },
  { name: 'Seattle', country: 'United States', latitude: 47.6062, longitude: -122.3321 },
  { name: 'New Jersey (Newark)', country: 'United States', latitude: 40.7357, longitude: -74.1724 },
  { name: 'Dubai', ta: 'துபாய்', country: 'United Arab Emirates', latitude: 25.2048, longitude: 55.2708 },
  { name: 'Abu Dhabi', country: 'United Arab Emirates', latitude: 24.4539, longitude: 54.3773 },
  { name: 'Doha', country: 'Qatar', latitude: 25.2854, longitude: 51.531 },
  { name: 'Riyadh', country: 'Saudi Arabia', latitude: 24.7136, longitude: 46.6753 },
  { name: 'Muscat', country: 'Oman', latitude: 23.588, longitude: 58.3829 },
  { name: 'Kuwait City', country: 'Kuwait', latitude: 29.3759, longitude: 47.9774 },
  { name: 'Sydney', ta: 'சிட்னி', country: 'Australia', latitude: -33.8688, longitude: 151.2093 },
  { name: 'Melbourne', country: 'Australia', latitude: -37.8136, longitude: 144.9631 },
  { name: 'Auckland', country: 'New Zealand', latitude: -36.8509, longitude: 174.7645 },
  { name: 'Frankfurt', country: 'Germany', latitude: 50.1109, longitude: 8.6821 },
  { name: 'Zurich', country: 'Switzerland', latitude: 47.3769, longitude: 8.5417 },
  { name: 'Amsterdam', country: 'Netherlands', latitude: 52.3676, longitude: 4.9041 },
  { name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 },
  { name: 'Hong Kong', country: 'China', latitude: 22.3193, longitude: 114.1694 },
  { name: 'Johannesburg', country: 'South Africa', latitude: -26.2041, longitude: 28.0473 },
  { name: 'Port Louis', country: 'Mauritius', latitude: -20.1609, longitude: 57.5012 },
];

/** Case-insensitive substring search across latin + Tamil names. */
export function searchCities(query: string, limit = 8): CityRecord[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const starts: CityRecord[] = [];
  const contains: CityRecord[] = [];
  for (const c of CITIES) {
    const hay = `${c.name} ${c.ta ?? ''} ${c.state ?? ''} ${c.country}`.toLowerCase();
    if (hay.startsWith(q) || c.name.toLowerCase().startsWith(q) || (c.ta ?? '').startsWith(query.trim())) {
      starts.push(c);
    } else if (hay.includes(q)) {
      contains.push(c);
    }
  }
  return [...starts, ...contains].slice(0, limit);
}
