/** Run: npx ts-node selfcheck.ts */
import assert from 'node:assert/strict';
import { FREE_AI_READINGS_PER_DAY, isPremium, recordUse, usedToday } from './services/quota';
import { stripMarkdown } from './services/claudeService';

async function main() {
  const day1 = new Date('2026-12-09T10:00:00Z');
  const day2 = new Date('2026-12-10T10:00:00Z');
  assert.equal(usedToday('install-abc', day1), 0);
  recordUse('install-abc', day1);
  assert.equal(usedToday('install-abc', day1), FREE_AI_READINGS_PER_DAY);
  assert.equal(usedToday('install-abc', day2), 0, 'quota resets next day');
  assert.equal(usedToday('install-xyz', day1), 0, 'quota is per install');

  delete process.env['REVENUECAT_SECRET_KEY'];
  assert.equal(await isPremium('install-abc', false), false);
  assert.equal(await isPremium('install-abc', true), false, 'claim refused without RC key');
  process.env['REVENUECAT_SECRET_KEY'] = 'sk_test';
  assert.equal(await isPremium('local_abc123', true), false, 'local ids are never premium');
  assert.equal(await isPremium('ip:1.2.3.4', true), false, 'ip fallback is never premium');
  delete process.env['REVENUECAT_SECRET_KEY'];

  const md = '# İşinizle İlgili\n\n**Geçmiş:** Beş *önemli* kart.\n- madde\n\n\n\nSon.';
  assert.equal(stripMarkdown(md), 'Geçmiş: Beş önemli kart.\nmadde\n\nSon.');
  console.log('selfcheck ok');
}

void main();
