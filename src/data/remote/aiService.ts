const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';
const API_SECRET = process.env.EXPO_PUBLIC_API_SECRET;
const REQUEST_TIMEOUT_MS = 30000;

export interface InterpretCard {
  /** Canonical card id in underscore format, e.g. major_00. */
  id: string;
  name: string;
  /** Card name as shown in the app, in the user's language. */
  displayName?: string;
  position?: string;
  isReversed: boolean;
}

export interface InterpretRequest {
  cards: InterpretCard[];
  spreadType: string;
  language: string;
  question?: string;
  moonPhase?: string;
}

export interface InterpretContext {
  installId: string;
  revenueCatUserId?: string;
  isPremium: boolean;
}

export interface InterpretResponse {
  interpretation: string;
}

/** Server says today's premium fair-use readings are used. */
export class PremiumLimitError extends Error {
  constructor() {
    super('premium_limit');
  }
}

/** Server says today's free AI reading is already used. */
export class FreeLimitError extends Error {
  constructor() {
    super('free_limit');
  }
}

/** Older servers may still return markdown; show plain text. */
export function stripMarkdown(text: string): string {
  return text
    .replace(/^\s{0,3}#{1,6}\s+.*$/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export class AIService {
  async interpret(request: InterpretRequest, context: InterpretContext): Promise<string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Install-Id': context.installId,
      'X-Premium': context.isPremium ? '1' : '0',
    };
    if (context.revenueCatUserId) headers['X-RC-User'] = context.revenueCatUserId;
    if (API_SECRET) headers['Authorization'] = `Bearer ${API_SECRET}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${API_BASE_URL}/api/interpret`, {
        method: 'POST',
        headers,
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
        if (error.code === 'free_limit') throw new FreeLimitError();
        if (error.code === 'premium_limit') throw new PremiumLimitError();
        throw new Error(error.error ?? 'Interpretation failed');
      }

      const data = (await response.json()) as InterpretResponse;
      if (!data.interpretation) throw new Error('Empty interpretation');
      return stripMarkdown(data.interpretation);
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const aiService = new AIService();
