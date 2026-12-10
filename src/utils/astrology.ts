// Offline astrology and numerology: everything here is computed on the device, no AI call.

export type Element = 'fire' | 'earth' | 'air' | 'water';
export type Modality = 'cardinal' | 'fixed' | 'mutable';
export type Planet =
  | 'sun' | 'moon' | 'mercury' | 'venus' | 'mars'
  | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';

export interface ZodiacSign {
  key: string;
  symbol: string;
  /** First day of the sign as [month 1-12, day]. */
  start: [number, number];
  ruler: Planet;
  luckyNumber: number;
  luckyColor: string;
}

const ELEMENTS: Element[] = ['fire', 'earth', 'air', 'water'];
const MODALITIES: Modality[] = ['cardinal', 'fixed', 'mutable'];

export const ZODIAC: ZodiacSign[] = [
  { key: 'aries', symbol: '♈', start: [3, 21], ruler: 'mars', luckyNumber: 9, luckyColor: '#E53935' },
  { key: 'taurus', symbol: '♉', start: [4, 20], ruler: 'venus', luckyNumber: 6, luckyColor: '#43A047' },
  { key: 'gemini', symbol: '♊', start: [5, 21], ruler: 'mercury', luckyNumber: 5, luckyColor: '#FDD835' },
  { key: 'cancer', symbol: '♋', start: [6, 21], ruler: 'moon', luckyNumber: 2, luckyColor: '#CFD8DC' },
  { key: 'leo', symbol: '♌', start: [7, 23], ruler: 'sun', luckyNumber: 1, luckyColor: '#FFB300' },
  { key: 'virgo', symbol: '♍', start: [8, 23], ruler: 'mercury', luckyNumber: 5, luckyColor: '#8D6E63' },
  { key: 'libra', symbol: '♎', start: [9, 23], ruler: 'venus', luckyNumber: 6, luckyColor: '#F48FB1' },
  { key: 'scorpio', symbol: '♏', start: [10, 23], ruler: 'pluto', luckyNumber: 8, luckyColor: '#B71C1C' },
  { key: 'sagittarius', symbol: '♐', start: [11, 22], ruler: 'jupiter', luckyNumber: 3, luckyColor: '#7E57C2' },
  { key: 'capricorn', symbol: '♑', start: [12, 22], ruler: 'saturn', luckyNumber: 4, luckyColor: '#607D8B' },
  { key: 'aquarius', symbol: '♒', start: [1, 20], ruler: 'uranus', luckyNumber: 4, luckyColor: '#29B6F6' },
  { key: 'pisces', symbol: '♓', start: [2, 19], ruler: 'neptune', luckyNumber: 7, luckyColor: '#26A69A' },
];

/** Sign by index, wrapping around the zodiac. */
export const zodiacSign = (index: number): ZodiacSign => ZODIAC[((index % 12) + 12) % 12] as ZodiacSign;
export const signElement = (index: number): Element => ELEMENTS[index % 4] as Element;
export const signModality = (index: number): Modality => MODALITIES[index % 3] as Modality;
/** The two other signs of the same element (trines), the classic best matches. */
export const signMatches = (index: number): number[] => [(index + 4) % 12, (index + 8) % 12];

/** Tropical sun sign index (0 = Aries) for a calendar date. */
export function sunSignIndex(date: Date): number {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  for (let i = 0; i < 12; i++) {
    const [sm, sd] = zodiacSign(i).start;
    const [em, ed] = zodiacSign(i + 1).start;
    const afterStart = m > sm || (m === sm && d >= sd);
    const beforeEnd = m < em || (m === em && d < ed);
    if (sm < em ? afterStart && beforeEnd : afterStart || beforeEnd) return i;
  }
  return 0;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Moon's ecliptic longitude in degrees, main perturbation terms only (accurate to about half a degree). */
export function moonLongitude(date: Date): number {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const L = 218.316 + 13.176396 * d;
  const M = rad(134.963 + 13.064993 * d);
  const Ms = rad(357.529 + 0.98560028 * d);
  const D = rad(297.85 + 12.190749 * d);
  const F = rad(93.272 + 13.22935 * d);
  // Largest periodic terms of the lunar theory (Meeus, ch. 47).
  const lon =
    L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D)
    + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F)
    + 0.059 * Math.sin(2 * D - 2 * M) + 0.057 * Math.sin(2 * D - Ms - M) + 0.053 * Math.sin(2 * D + M)
    + 0.046 * Math.sin(2 * D - Ms) + 0.041 * Math.sin(M - Ms) - 0.035 * Math.sin(D) - 0.03 * Math.sin(M + Ms);
  return ((lon % 360) + 360) % 360;
}

export const moonSignIndex = (date: Date): number => Math.floor(moonLongitude(date) / 30);

/** Deterministic 0..1 values per seed so a horoscope stays the same all day. */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export type MoonMood = 'same' | 'friendly' | 'neutral';

export function moonMood(sign: number, moonSign: number): MoonMood {
  const a = signElement(sign);
  const b = signElement(moonSign);
  if (a === b) return 'same';
  const pair = [a, b].sort().join('-');
  return pair === 'air-fire' || pair === 'earth-water' ? 'friendly' : 'neutral';
}

export interface DailyHoroscope {
  moonSign: number;
  mood: MoonMood;
  love: number;
  career: number;
  energy: number;
  focus: number;
  advice: number;
  luckyNumber: number;
  luckyHour: number;
}

export const FOCUS_COUNT = 8;
export const ADVICE_COUNT = 8;

export function dailyHoroscope(sign: number, date: Date): DailyHoroscope {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const moonSign = moonSignIndex(noon);
  const mood = moonMood(sign, moonSign);
  const bonus = mood === 'same' ? 1 : mood === 'friendly' ? 0.5 : 0;
  const rand = seeded(`${noon.toDateString()}|${sign}`);
  const stars = () => Math.max(1, Math.min(5, Math.round(2 + rand() * 2.4 + bonus)));
  return {
    moonSign,
    mood,
    love: stars(),
    career: stars(),
    energy: stars(),
    focus: Math.floor(rand() * FOCUS_COUNT),
    advice: Math.floor(rand() * ADVICE_COUNT),
    luckyNumber: 1 + Math.floor(rand() * 9),
    luckyHour: 8 + Math.floor(rand() * 14),
  };
}

const MASTER = new Set([11, 22, 33]);

function reduce(n: number, keepMaster = true): number {
  while (n > 9 && !(keepMaster && MASTER.has(n))) {
    n = String(n).split('').reduce((a, c) => a + Number(c), 0);
  }
  return n;
}

/** Life path: day, month and year reduced separately, master numbers kept. */
export function lifePath(birth: Date): number {
  return reduce(reduce(birth.getDate()) + reduce(birth.getMonth() + 1) + reduce(birth.getFullYear()));
}

export function personalYear(birth: Date, today: Date): number {
  return reduce(reduce(birth.getDate()) + reduce(birth.getMonth() + 1) + reduce(today.getFullYear()), false);
}

export function personalDay(birth: Date, today: Date): number {
  return reduce(personalYear(birth, today) + reduce(today.getMonth() + 1) + reduce(today.getDate()), false);
}

/** Parses the stored 'YYYY-MM-DD' birth date. */
export function parseBirthDate(value: string | null): Date | null {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.getDate() === Number(m[3]) ? date : null;
}
