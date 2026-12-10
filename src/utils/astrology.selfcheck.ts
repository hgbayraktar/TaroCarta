/** Run: npx ts-node --transpile-only src/utils/astrology.selfcheck.ts */
import assert from 'node:assert/strict';
import {
  sunSignIndex, moonSignIndex, dailyHoroscope, lifePath, personalYear, personalDay,
  parseBirthDate, moonMood,
} from './astrology';

const d = (y: number, m: number, day: number, h = 12) => new Date(y, m - 1, day, h);

assert.equal(sunSignIndex(d(1990, 3, 21)), 0, 'Aries start');
assert.equal(sunSignIndex(d(1990, 4, 19)), 0, 'Aries end');
assert.equal(sunSignIndex(d(1990, 12, 25)), 9, 'Capricorn across year end');
assert.equal(sunSignIndex(d(1990, 1, 10)), 9, 'Capricorn in January');
assert.equal(sunSignIndex(d(1990, 2, 28)), 11, 'Pisces');
assert.equal(sunSignIndex(d(1985, 11, 2)), 7, 'Scorpio');

// New moon of 2026-12-09 (Sun ~17° Sagittarius): the Moon must be in Sagittarius too.
assert.equal(moonSignIndex(new Date(Date.UTC(2026, 11, 9, 0, 51))), 8, 'new moon Dec 2026 in Sagittarius');

assert.equal(moonMood(0, 4), 'same');
assert.equal(moonMood(0, 2), 'friendly');
assert.equal(moonMood(0, 3), 'neutral');

const h1 = dailyHoroscope(3, d(2026, 12, 10, 8));
const h2 = dailyHoroscope(3, d(2026, 12, 10, 22));
assert.deepEqual(h1, h2, 'same horoscope all day');
for (const v of [h1.love, h1.career, h1.energy]) assert.ok(v >= 1 && v <= 5);

assert.equal(lifePath(d(1985, 7, 14)), 8, '5 + 7 + 5 = 17 → 8');
assert.equal(lifePath(d(1960, 11, 4)), 22, '4 + 11 + 7 = 22 kept as master');
assert.equal(personalYear(d(1985, 7, 14), d(2026, 1, 1)), 4, '5 + 7 + 1 = 13 → 4');
assert.ok(personalDay(d(1985, 7, 14), d(2026, 12, 10)) <= 9);

assert.equal(parseBirthDate('1990-02-30'), null, 'invalid date rejected');
assert.equal(parseBirthDate('1990-02-28')?.getDate(), 28);
console.log('astrology selfcheck ok');
