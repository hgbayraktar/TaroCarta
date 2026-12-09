import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const API_SECRET = process.env['API_SECRET'];

/** Constant-time comparison; hashing first makes the lengths equal. */
function secretMatches(token: string, secret: string): boolean {
  const a = createHash('sha256').update(token).digest();
  const b = createHash('sha256').update(secret).digest();
  return timingSafeEqual(a, b);
}

export function requireApiSecret(req: Request, res: Response, next: NextFunction): void {
  if (!API_SECRET) {
    console.error('[auth] API_SECRET is not set — all requests are blocked');
    res.status(503).json({ error: 'Service misconfigured' });
    return;
  }

  const authHeader = req.headers['authorization'];
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token || !secretMatches(token, API_SECRET)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  next();
}