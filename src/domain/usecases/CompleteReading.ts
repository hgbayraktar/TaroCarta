import type { DrawnCard, SpreadType } from '../entities/Reading';
import type { IJournalRepository } from '../repositories/IJournalRepository';
import type { GetAIInterpretation } from './GetAIInterpretation';
import { generateId } from '../../data/local/database';

export interface CompleteReadingRequest {
  readingId: string;
  cards: DrawnCard[];
  spreadType: SpreadType;
  question?: string;
  language: string;
  afterReward?: boolean;
}

export interface CompleteReadingResult {
  interpretation: string;
  journalEntryId: string;
}

/** Fetches the AI interpretation and stores the full reading in the journal. */
export class CompleteReading {
  constructor(
    private readonly getAIInterpretation: GetAIInterpretation,
    private readonly journalRepository: IJournalRepository
  ) {}

  async execute(request: CompleteReadingRequest): Promise<CompleteReadingResult> {
    const interpretation = await this.getAIInterpretation.execute({
      cards: request.cards,
      spreadType: request.spreadType,
      question: request.question,
      language: request.language,
      afterReward: request.afterReward,
    });

    const journalEntryId = generateId();
    await this.journalRepository.saveEntry({
      id: journalEntryId,
      readingId: request.readingId,
      cardIds: request.cards.map((dc) => dc.card.id),
      cards: request.cards.map((dc) => ({
        id: dc.card.id,
        isReversed: dc.isReversed,
        position: dc.position,
      })),
      note: '',
      createdAt: new Date(),
      spreadType: request.spreadType,
      interpretation,
      question: request.question,
      language: request.language,
    });

    return { interpretation, journalEntryId };
  }
}
