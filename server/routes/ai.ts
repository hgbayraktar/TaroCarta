import { Router, type Request, type Response } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { interpretCards } from '../services/claudeService';
import { requireApiSecret } from '../middleware/auth';
import { cardNameFromId } from '../data/cards';
import { freeAllowed, isPremium, premiumAllowed, recordFreeUse, recordPremiumUse } from '../services/quota';

const INSTALL_ID_PATTERN = /^[A-Za-z0-9$_:.-]{8,100}$/;

export const aiRouter = Router();

const SUPPORTED_LANGUAGES = ['en', 'tr', 'de', 'fr', 'nl', 'es', 'ar', 'fa'] as const;
const SPREAD_TYPES = [
  'daily',
  'single',
  'three_card',
  'celtic_cross',
  'relationship',
  'love',
  'soulmate',
  'ex_lover',
  'marriage',
  'career',
  'money',
  'decision',
  'horseshoe',
  'pentagram',
  'new_moon',
  'full_moon',
  'zodiac',
  'mind_body_spirit',
  'self_discovery',
  'shadow_work',
  'life_path',
  'dream',
  'weekly',
  'monthly',
  'year_ahead',
] as const;
const CARD_ID_PATTERN = /^(major|wands|cups|swords|pentacles)[-_]\d{2}$/i;
// \p{M} and ZWNJ/ZWJ: Persian/Arabic names use joiners and diacritics.
const SAFE_TEXT_PATTERN = /^[\p{L}\p{M}\p{N}\s\u200C\u200D'’&,.()-]+$/u;

// Mobile carriers put many users behind one IP, so per-user limits are keyed by install id.
// Faked ids cannot raise AI cost: the free quota is also capped per IP and globally (quota.ts).
function keyByInstall(req: Request): string {
  const id = req.header('x-install-id');
  return id && INSTALL_ID_PATTERN.test(id) ? `id:${id}` : ipKeyGenerator(req.ip ?? '');
}

/** Flood guard per network address, loose enough for a shared carrier IP. */
const perIpFloodLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment.' },
});

const perMinuteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: keyByInstall,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment.' },
});

const perDayLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 60,
  keyGenerator: keyByInstall,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Daily limit reached. Please try again tomorrow.' },
});

const sanitizedQuestion = z
  .string()
  .max(200)
  .transform((s) => s.replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{M}\p{N}\p{P}\s\u200C\u200D]/gu, '').trim())
  .optional();

const CardSchema = z.object({
  id: z.string().regex(CARD_ID_PATTERN).optional(),
  name: z.string().min(1).max(40).regex(SAFE_TEXT_PATTERN),
  displayName: z.string().min(1).max(60).regex(SAFE_TEXT_PATTERN).optional(),
  position: z.string().max(40).regex(SAFE_TEXT_PATTERN).optional(),
  isReversed: z.boolean().default(false),
});

const InterpretSchema = z.object({
  cards: z.array(CardSchema).min(1).max(12),
  spreadType: z.enum(SPREAD_TYPES).default('single'),
  question: sanitizedQuestion,
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  moonPhase: z.string().max(40).regex(SAFE_TEXT_PATTERN).optional(),
});

/** Older app builds send only card ids. */
const LegacyInterpretSchema = z.object({
  cardIds: z.array(z.string().regex(CARD_ID_PATTERN)).min(1).max(10),
  question: sanitizedQuestion,
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
});

function parseRequest(body: unknown) {
  const current = InterpretSchema.safeParse(body);
  if (current.success) {
    return {
      ...current.data,
      cards: current.data.cards.map((card) => ({
        name: (card.id && cardNameFromId(card.id)) || card.name,
        displayName: card.displayName,
        position: card.position,
        isReversed: card.isReversed,
      })),
    };
  }

  const legacy = LegacyInterpretSchema.safeParse(body);
  if (legacy.success) {
    const names = legacy.data.cardIds.map(cardNameFromId);
    if (names.some((name) => !name)) return null;
    return {
      cards: names.map((name) => ({ name: name as string, isReversed: false })),
      spreadType: legacy.data.cardIds.length === 1 ? ('single' as const) : ('three_card' as const),
      question: legacy.data.question,
      language: legacy.data.language,
    };
  }
  return null;
}

aiRouter.post(
  '/interpret',
  requireApiSecret,
  perIpFloodLimiter,
  perMinuteLimiter,
  perDayLimiter,
  async (req: Request, res: Response) => {
    const parsed = parseRequest(req.body);

    if (!parsed) {
      res.status(400).json({ error: 'Invalid request' });
      return;
    }

    // Older builds send no install id: fall back to the client IP.
    const headerId = req.header('x-install-id');
    const ip = req.ip ?? 'unknown';
    const installId = headerId && INSTALL_ID_PATTERN.test(headerId) ? headerId : `ip:${ip}`;
    // Premium is checked against the RevenueCat app user id; older builds sent it as the install id.
    const rcHeader = req.header('x-rc-user');
    const rcUser = rcHeader && INSTALL_ID_PATTERN.test(rcHeader) ? rcHeader : installId;
    const premium = await isPremium(rcUser, req.header('x-premium') === '1');

    if (!premium && !freeAllowed(installId, ip)) {
      res.status(429).json({ error: 'Daily free reading used', code: 'free_limit' });
      return;
    }
    if (premium && !premiumAllowed(rcUser)) {
      res.status(429).json({ error: 'Daily premium readings used', code: 'premium_limit' });
      return;
    }

    try {
      const interpretation = await interpretCards({
        ...parsed,
        moonPhase: premium && 'moonPhase' in parsed ? parsed.moonPhase : undefined,
      });
      if (premium) recordPremiumUse(rcUser);
      else recordFreeUse(installId, ip);
      res.json({ interpretation });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Interpretation failed';
      console.error('[AI route error]', message);
      res.status(500).json({ error: 'Could not generate interpretation. Please try again.' });
    }
  }
);
