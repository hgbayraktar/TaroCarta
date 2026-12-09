/** Run: npx ts-node --transpile-only src/utils/streak.selfcheck.ts */
import assert from 'node:assert/strict';
import { dayKey, nextStreak } from './streak';

const dec9 = new Date(2026, 11, 9);
assert.equal(dayKey(dec9), '2026-12-09');
assert.equal(nextStreak(null, 0, dec9), 1, 'first visit');
assert.equal(nextStreak('2026-12-09', 4, dec9), 4, 'same day keeps streak');
assert.equal(nextStreak('2026-12-08', 4, dec9), 5, 'consecutive day increments');
assert.equal(nextStreak('2026-12-06', 4, dec9), 1, 'gap resets');
assert.equal(nextStreak('2026-12-31', 9, new Date(2027, 0, 1)), 10, 'year boundary');
assert.equal(nextStreak('2026-02-28', 2, new Date(2026, 2, 1)), 3, 'month boundary');
console.log('streak selfcheck ok');
