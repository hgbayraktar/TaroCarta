import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { verifyRewardCallback } from '../services/adReward';
import { grantRewardBonus } from '../services/quota';

/** AdMob rewarded-ad SSV callback. Called by Google, so it uses the signature instead of the API secret. */
export const rewardsRouter = Router();

rewardsRouter.get(
  '/reward',
  rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false }),
  async (req, res) => {
    const rawQuery = req.originalUrl.split('?')[1] ?? '';
    try {
      const reward = await verifyRewardCallback(rawQuery);
      if (!reward) {
        res.status(400).json({ error: 'Invalid signature' });
        return;
      }
      grantRewardBonus(reward.userId, reward.transactionId);
      res.json({ ok: true });
    } catch (err) {
      console.error('[reward] verification failed', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Verification unavailable' });
    }
  }
);
