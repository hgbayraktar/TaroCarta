import { createPublicKey, createVerify, type KeyObject } from 'node:crypto';

/**
 * AdMob server-side verification (SSV): after a rewarded ad, Google calls our callback URL with
 * a query string signed by one of its published ECDSA keys. Only a verified callback grants a
 * bonus reading, so a client cannot fake "I watched an ad".
 */
const KEYS_URL = 'https://www.gstatic.com/admob/reward/verifier-keys.json';
const KEYS_TTL_MS = 24 * 60 * 60 * 1000;

let cachedKeys: { keys: Map<string, KeyObject>; fetchedAt: number } | null = null;

async function getGoogleKeys(): Promise<Map<string, KeyObject>> {
  if (cachedKeys && Date.now() - cachedKeys.fetchedAt < KEYS_TTL_MS) return cachedKeys.keys;
  const res = await fetch(KEYS_URL);
  if (!res.ok) throw new Error(`verifier keys ${res.status}`);
  const body = (await res.json()) as { keys: { keyId: number | string; pem: string }[] };
  const keys = new Map(body.keys.map((k) => [String(k.keyId), createPublicKey(k.pem)]));
  cachedKeys = { keys, fetchedAt: Date.now() };
  return keys;
}

export interface RewardCallback {
  userId: string;
  transactionId: string;
}

/**
 * Verifies a raw SSV query string (everything after "?"). Google puts `signature` and `key_id`
 * last; the signed message is the query up to "&signature=".
 */
export function verifyRewardQuery(rawQuery: string, keys: Map<string, KeyObject>): RewardCallback | null {
  const sigIndex = rawQuery.indexOf('&signature=');
  if (sigIndex < 0) return null;
  const message = rawQuery.slice(0, sigIndex);
  const params = new URLSearchParams(rawQuery);
  const signature = params.get('signature');
  const key = keys.get(params.get('key_id') ?? '');
  const userId = params.get('user_id');
  const transactionId = params.get('transaction_id');
  if (!signature || !key || !userId || !transactionId) return null;

  const verifier = createVerify('sha256');
  verifier.update(message);
  const ok = verifier.verify(key, Buffer.from(signature, 'base64url'));
  return ok ? { userId, transactionId } : null;
}

export async function verifyRewardCallback(rawQuery: string): Promise<RewardCallback | null> {
  return verifyRewardQuery(rawQuery, await getGoogleKeys());
}
