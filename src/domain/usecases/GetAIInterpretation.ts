import i18n from '../../i18n';
import type { AIService } from '../../data/remote/aiService';
import type { DrawnCard, SpreadType } from '../entities/Reading';
import { getInstallId, getRevenueCatUserId } from '../../services/purchaseService';
import { useSubscriptionStore } from '../../store/useSubscriptionStore';
import { getMoonPhase } from '../../utils/moonPhase';

export interface AIInterpretationRequest {
  cards: DrawnCard[];
  spreadType: SpreadType;
  question?: string;
  language: string;
}

export class GetAIInterpretation {
  constructor(private readonly aiService: AIService) {}

  async execute(request: AIInterpretationRequest): Promise<string> {
    const isPremium = useSubscriptionStore.getState().isPremium;
    return this.aiService.interpret(
      {
        cards: request.cards.map((dc) => ({
          id: dc.card.id.replace(/-/g, '_'),
          name: i18n.t(dc.card.nameKey, { lng: 'en' }),
          displayName: i18n.t(dc.card.nameKey),
          position: dc.position ? i18n.t(dc.position, { lng: 'en' }) : undefined,
          isReversed: dc.isReversed,
        })),
        spreadType: request.spreadType,
        question: request.question,
        language: request.language,
        moonPhase: isPremium ? i18n.t(getMoonPhase().nameKey, { lng: 'en' }) : undefined,
      },
      { installId: await getInstallId(), revenueCatUserId: await getRevenueCatUserId(), isPremium }
    );
  }
}
