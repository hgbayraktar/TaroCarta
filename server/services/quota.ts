/**
 * Free-tier AI quota, enforced on the server so reinstalling the app does not reset it.
 *
 * shortcut: counts live in memory and reset when the server restarts; move to Redis/Postgres
 * if restarts become frequent or the server is scaled to more than one instance.
 */

export const FREE_AI_READINGS_PER_DAY = 1;
/**
 * The app's API secret can be extracted from the bundle and install ids can be faked, so free
 * readings are also capped per network address and across all users: a hard ceiling on daily cost.
 */
export const FREE_PER_IP_PER_DAY = 10;
export const FREE_GLOBAL_PER_DAY = Number(process.env['FREE_GLOBAL_PER_DAY'] ?? 2000);
const ENTITLEMENT_ID = 'premium';
const PREMIUM_CACHE_MS = 10 * 60 * 1000;

const usage = new Map<string, { day: string; count: number }>();
const premiumCache = new Map<string, { premium: boolean; checkedAt: number }>();

function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function usedToday(installId: string, now = new Date()): number {
  const entry = usage.get(installId);
  return entry && entry.day === utcDay(now) ? entry.count : 0;
}

export function recordUse(installId: string, now = new Date()): void {
  const day = utcDay(now);
  const entry = usage.get(installId);
  usage.set(installId, { day, count: entry && entry.day === day ? entry.count + 1 : 1 });
  if (usage.size > 100_000) {
    for (const [key, value] of usage) if (value.day !== day) usage.delete(key);
  }
}

/** Extra readings a free user can earn per day by watching rewarded ads (verified by AdMob SSV). */
export const MAX_REWARDED_PER_DAY = 2;
const seenTransactions = new Map<string, string>();

/** Grants one bonus reading for a verified ad view. Replayed or over-limit callbacks are ignored. */
export function grantRewardBonus(installId: string, transactionId: string, now = new Date()): boolean {
  const day = utcDay(now);
  if (seenTransactions.has(transactionId)) return false;
  if (usedToday(`bonus:${installId}`, now) >= MAX_REWARDED_PER_DAY) return false;
  seenTransactions.set(transactionId, day);
  recordUse(`bonus:${installId}`, now);
  if (seenTransactions.size > 100_000) {
    for (const [tx, d] of seenTransactions) if (d !== day) seenTransactions.delete(tx);
  }
  return true;
}

/**
 * Premium fair-use cap, keyed by the RevenueCat user so rotating install ids cannot raise it.
 * The app's paywall and locale texts promise this number; change them together.
 */
export const PREMIUM_READINGS_PER_DAY = 10;

export function premiumAllowed(rcUser: string, now = new Date()): boolean {
  return usedToday(`premium:${rcUser}`, now) < PREMIUM_READINGS_PER_DAY;
}

export function recordPremiumUse(rcUser: string, now = new Date()): void {
  recordUse(`premium:${rcUser}`, now);
}

/** Whether a free reading is allowed for this install on this network today. */
export function freeAllowed(installId: string, ip: string, now = new Date()): boolean {
  const allowance = FREE_AI_READINGS_PER_DAY + usedToday(`bonus:${installId}`, now);
  return (
    usedToday(installId, now) < allowance &&
    usedToday(`net:${ip}`, now) < FREE_PER_IP_PER_DAY &&
    usedToday('global', now) < FREE_GLOBAL_PER_DAY
  );
}

export function recordFreeUse(installId: string, ip: string, now = new Date()): void {
  recordUse(installId, now);
  recordUse(`net:${ip}`, now);
  recordUse('global', now);
}

/**
 * Checks the RevenueCat entitlement for an app user id.
 * Fails closed: without REVENUECAT_SECRET_KEY a premium claim cannot be verified, so it is refused.
 */
let warnedNoKey = false;
export async function isPremium(installId: string, claimed: boolean): Promise<boolean> {
  if (!claimed) return false;
  const key = process.env['REVENUECAT_SECRET_KEY'];
  if (!key) {
    if (!warnedNoKey) {
      console.error('[quota] REVENUECAT_SECRET_KEY not set: premium claims are refused until it is added');
      warnedNoKey = true;
    }
    return false;
  }
  if (installId.startsWith('ip:') || installId.startsWith('local_')) return false;

  const cached = premiumCache.get(installId);
  if (cached && Date.now() - cached.checkedAt < PREMIUM_CACHE_MS) return cached.premium;

  try {
    const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(installId)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw new Error(`RevenueCat ${res.status}`);
    const body = (await res.json()) as {
      subscriber?: { entitlements?: Record<string, { expires_date: string | null }> };
    };
    const ent = body.subscriber?.entitlements?.[ENTITLEMENT_ID];
    const premium = !!ent && (ent.expires_date === null || new Date(ent.expires_date) > new Date());
    premiumCache.set(installId, { premium, checkedAt: Date.now() });
    return premium;
  } catch (err) {
    console.error('[quota] RevenueCat check failed', err instanceof Error ? err.message : err);
    return false;
  }
}
