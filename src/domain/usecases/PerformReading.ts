import type { ICardRepository } from '../repositories/ICardRepository';
import type { Reading, SpreadType, DrawnCard } from '../entities/Reading';
import { generateId } from '../../data/local/database';
import { getSpread } from '../../constants/spreads';

const REVERSED_PROBABILITY = 0.3;

export class PerformReading {
  constructor(private readonly cardRepository: ICardRepository) {}

  execute(spreadType: SpreadType, question?: string): Reading {
    const spread = getSpread(spreadType);
    const count = spread?.cardCount ?? 1;
    const cards = this.cardRepository.getRandomCards(count);

    const drawnCards: DrawnCard[] = cards.map((card, index) => ({
      card,
      isReversed: Math.random() < REVERSED_PROBABILITY,
      position: spread?.positionKeys[index],
    }));

    return {
      id: generateId(),
      spreadType,
      cards: drawnCards,
      question,
      createdAt: new Date(),
    };
  }
}
