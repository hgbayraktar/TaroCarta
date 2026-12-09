/** Run: npx ts-node selfcheck.ts */
import assert from 'node:assert/strict';
import { FREE_AI_READINGS_PER_DAY, FREE_PER_IP_PER_DAY, freeAllowed, isPremium, recordFreeUse, recordUse, usedToday } from './services/quota';
import { stripMarkdown } from './services/claudeService';
import { generateKeyPairSync, createSign } from 'node:crypto';
import { verifyRewardQuery } from './services/adReward';
import { grantRewardBonus, MAX_REWARDED_PER_DAY, PREMIUM_READINGS_PER_DAY, premiumAllowed, recordPremiumUse } from './services/quota';

async function main() {
  const day1 = new Date('2026-12-09T10:00:00Z');
  const day2 = new Date('2026-12-10T10:00:00Z');
  assert.equal(usedToday('install-abc', day1), 0);
  recordUse('install-abc', day1);
  assert.equal(usedToday('install-abc', day1), FREE_AI_READINGS_PER_DAY);
  assert.equal(usedToday('install-abc', day2), 0, 'quota resets next day');
  assert.equal(usedToday('install-xyz', day1), 0, 'quota is per install');

  assert.equal(freeAllowed('install-abc', '9.9.9.9', day1), false, 'used install is blocked');
  for (let i = 0; i < FREE_PER_IP_PER_DAY; i++) {
    assert.equal(freeAllowed(`fake-install-${i}`, '5.5.5.5', day1), true);
    recordFreeUse(`fake-install-${i}`, '5.5.5.5', day1);
  }
  assert.equal(freeAllowed('fresh-install-1', '5.5.5.5', day1), false, 'faked ids capped per ip');
  assert.equal(freeAllowed('fresh-install-1', '6.6.6.6', day1), true, 'other networks unaffected');

  delete process.env['REVENUECAT_SECRET_KEY'];
  assert.equal(await isPremium('install-abc', false), false);
  assert.equal(await isPremium('install-abc', true), false, 'claim refused without RC key');
  process.env['REVENUECAT_SECRET_KEY'] = 'sk_test';
  assert.equal(await isPremium('local_abc123', true), false, 'local ids are never premium');
  assert.equal(await isPremium('ip:1.2.3.4', true), false, 'ip fallback is never premium');
  delete process.env['REVENUECAT_SECRET_KEY'];

  // Rewarded ads: a correctly signed SSV callback verifies; tampering or a wrong key does not.
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const keys = new Map([['42', publicKey]]);
  const message = 'ad_network=5450213213286189855&ad_unit=123&reward_amount=1&reward_item=reading&timestamp=1765000000000&transaction_id=tx1&user_id=dev_abc123';
  const sig = createSign('sha256').update(message).sign(privateKey).toString('base64url');
  assert.deepEqual(verifyRewardQuery(`${message}&signature=${sig}&key_id=42`, keys), { userId: 'dev_abc123', transactionId: 'tx1' });
  assert.equal(verifyRewardQuery(`${message.replace('dev_abc123', 'dev_evil00')}&signature=${sig}&key_id=42`, keys), null, 'tampered');
  assert.equal(verifyRewardQuery(`${message}&signature=${sig}&key_id=7`, keys), null, 'unknown key');

  // Bonus readings: verified rewards raise today's allowance, replays and extras are ignored.
  assert.equal(freeAllowed('reward-user', '7.7.7.7', day1), true);
  recordFreeUse('reward-user', '7.7.7.7', day1);
  assert.equal(freeAllowed('reward-user', '7.7.7.7', day1), false);
  assert.equal(grantRewardBonus('reward-user', 'tx-a', day1), true);
  assert.equal(grantRewardBonus('reward-user', 'tx-a', day1), false, 'replayed transaction');
  assert.equal(freeAllowed('reward-user', '7.7.7.7', day1), true, 'bonus allows one more');
  for (let i = 1; i < MAX_REWARDED_PER_DAY; i++) grantRewardBonus('reward-user', `tx-b${i}`, day1);
  assert.equal(grantRewardBonus('reward-user', 'tx-over', day1), false, 'daily bonus cap');

  // Premium fair-use cap follows the RevenueCat user, whatever install id is sent.
  for (let i = 0; i < PREMIUM_READINGS_PER_DAY; i++) {
    assert.equal(premiumAllowed('rc-user-1', day1), true);
    recordPremiumUse('rc-user-1', day1);
  }
  assert.equal(premiumAllowed('rc-user-1', day1), false, 'premium daily cap');
  assert.equal(premiumAllowed('rc-user-1', day2), true, 'premium cap resets next day');

  const md = '# İşinizle İlgili\n\n**Geçmiş:** Beş *önemli* kart.\n- madde\n\n\n\nSon.';
  assert.equal(stripMarkdown(md), 'Geçmiş: Beş önemli kart.\nmadde\n\nSon.');
  console.log('selfcheck ok');
}

void main();
