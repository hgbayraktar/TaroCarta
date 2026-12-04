import i18n from '../../i18n';
import type { AIService } from '../../data/remote/aiService';
import type { DrawnCard, SpreadType } from '../entities/Reading';

export interface AIInterpretationRequest {
  cards: DrawnCard[];
  spreadType: SpreadType;
  question?: string;
  language: string;
}

export class GetAIInterpretation {
  constructor(private readonly aiService: AIService) {}

  async execute(request: AIInterpretationRequest): Promise<string> {
    return this.aiService.interpret({
      cards: request.cards.map((dc) => ({
        id: dc.card.id.replace(/-/g, '_'),
        name: i18n.t(dc.card.nameKey, { lng: 'en' }),
        position: dc.position ? i18n.t(dc.position, { lng: 'en' }) : undefined,
        isReversed: dc.isReversed,
      })),
      spreadType: request.spreadType,
      question: request.question,
      language: request.language,
    });
  }
}
