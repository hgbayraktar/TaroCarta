const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';
const API_SECRET = process.env.EXPO_PUBLIC_API_SECRET;
const REQUEST_TIMEOUT_MS = 30000;

export interface InterpretCard {
  /** Canonical card id in underscore format, e.g. major_00. */
  id: string;
  name: string;
  position?: string;
  isReversed: boolean;
}

export interface InterpretRequest {
  cards: InterpretCard[];
  spreadType: string;
  language: string;
  question?: string;
}

export interface InterpretResponse {
  interpretation: string;
}

export class AIService {
  async interpret(request: InterpretRequest): Promise<string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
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
        const error = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(error.error ?? 'Interpretation failed');
      }

      const data = (await response.json()) as InterpretResponse;
      if (!data.interpretation) throw new Error('Empty interpretation');
      return data.interpretation;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const aiService = new AIService();
