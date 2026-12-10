import { moonLongitude } from './astrology';

export type MoonPhaseKey =
  | 'new' | 'waxing_crescent' | 'first_quarter' | 'waxing_gibbous'
  | 'full' | 'waning_gibbous' | 'last_quarter' | 'waning_crescent';

export const MOON_PHASES: readonly MoonPhaseKey[] = [
  'new', 'waxing_crescent', 'first_quarter', 'waxing_gibbous',
  'full', 'waning_gibbous', 'last_quarter', 'waning_crescent',
];

export const MOON_EMOJI: Record<MoonPhaseKey, string> = {
  new: '🌑', waxing_crescent: '🌒', first_quarter: '🌓', waxing_gibbous: '🌔',
  full: '🌕', waning_gibbous: '🌖', last_quarter: '🌗', waning_crescent: '🌘',
};

export interface MoonPhaseResult {
  key: MoonPhaseKey;
  nameKey: string;
  symbol: string;
  /** Moon minus Sun ecliptic longitude, 0..360 (0 = new, 180 = full). */
  elongation: number;
  /** Lit fraction of the disc, 0..1. */
  illumination: number;
  /** Days since the last new moon. */
  age: number;
}

const SYNODIC_DAYS = 29.530588;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Sun's apparent ecliptic longitude in degrees (low-precision almanac formula, ~0.01°). */
export function sunLongitude(date: Date): number {
  const n = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const L = 280.46 + 0.9856474 * n;
  const g = rad(357.528 + 0.9856003 * n);
  const lon = L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  return ((lon % 360) + 360) % 360;
}

export function elongation(date: Date): number {
  return (((moonLongitude(date) - sunLongitude(date)) % 360) + 360) % 360;
}

/** Principal phases (new, quarters, full) cover about a day either side; the rest is crescent or gibbous. */
function phaseKey(e: number): MoonPhaseKey {
  if (e < 12 || e >= 348) return 'new';
  if (e < 78) return 'waxing_crescent';
  if (e < 102) return 'first_quarter';
  if (e < 168) return 'waxing_gibbous';
  if (e < 192) return 'full';
  if (e < 258) return 'waning_gibbous';
  if (e < 282) return 'last_quarter';
  return 'waning_crescent';
}

export function getMoonPhase(date: Date = new Date()): MoonPhaseResult {
  const e = elongation(date);
  const key = phaseKey(e);
  return {
    key,
    nameKey: `moon.${key}`,
    symbol: MOON_EMOJI[key],
    elongation: e,
    illumination: (1 - Math.cos(rad(e))) / 2,
    age: (e / 360) * SYNODIC_DAYS,
  };
}

/** Next moment after `from` when the elongation reaches `target` degrees (0 = new moon, 180 = full moon). */
export function nextMoonEvent(target: 0 | 180, from: Date = new Date()): Date {
  const gap = (t: number) => (((elongation(new Date(t)) - target) % 360) + 360) % 360;
  const HOUR = 3600000;
  let t = from.getTime();
  let prev = gap(t);
  // Elongation grows ~0.5°/hour; the gap wraps from ~360 to ~0 at the event.
  for (let i = 0; i < 24 * 31; i++) {
    const next = gap(t + HOUR);
    if (next < prev) {
      let lo = t;
      let hi = t + HOUR;
      for (let k = 0; k < 20; k++) {
        const mid = (lo + hi) / 2;
        if (gap(mid) > 180) lo = mid;
        else hi = mid;
      }
      return new Date(hi);
    }
    prev = next;
    t += HOUR;
  }
  return new Date(t);
}
