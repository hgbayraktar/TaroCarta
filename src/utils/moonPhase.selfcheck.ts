/** Run: npx tsx src/utils/moonPhase.selfcheck.ts */
import assert from 'node:assert/strict';
import { getMoonPhase, nextMoonEvent } from './moonPhase';

const minutes = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) / 60000;

// New moon 2026-12-09 00:51 UTC (01:51 in the Netherlands).
const newMoon = nextMoonEvent(0, new Date(Date.UTC(2026, 11, 1)));
assert.ok(minutes(newMoon, new Date(Date.UTC(2026, 11, 9, 0, 51))) < 90, `new moon found at ${newMoon.toISOString()}`);

assert.equal(getMoonPhase(new Date(Date.UTC(2026, 11, 9, 1))).key, 'new');
assert.equal(getMoonPhase(new Date(Date.UTC(2026, 11, 10, 12))).key, 'waxing_crescent', 'Dec 10: waxing crescent');

// The full moon follows about 14.8 days later.
const full = nextMoonEvent(180, newMoon);
const days = (full.getTime() - newMoon.getTime()) / 86400000;
assert.ok(days > 13.5 && days < 16, `full moon ${days.toFixed(1)} days after new`);
assert.equal(getMoonPhase(full).key, 'full');
assert.ok(getMoonPhase(full).illumination > 0.99);
console.log('moon selfcheck ok', newMoon.toISOString(), full.toISOString());

// Eclipse new moons are timed to the minute by observatories.
const eclipse2024 = nextMoonEvent(0, new Date(Date.UTC(2024, 3, 1)));
assert.ok(minutes(eclipse2024, new Date(Date.UTC(2024, 3, 8, 18, 21))) < 20, 'eclipse new moon 2024-04-08 18:21 UTC');
const eclipse2017 = nextMoonEvent(0, new Date(Date.UTC(2017, 7, 15)));
assert.ok(minutes(eclipse2017, new Date(Date.UTC(2017, 7, 21, 18, 30))) < 20, 'eclipse new moon 2017-08-21 18:30 UTC');
console.log('eclipse checks ok');
