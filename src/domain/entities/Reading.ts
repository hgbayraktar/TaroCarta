import type { TarotCard } from './TarotCard';

export type SpreadType = 'daily' | 'single' | 'three_card' | 'celtic_cross' | 'relationship';

export interface DrawnCard {
  card: TarotCard;
  isReversed: boolean;
  /** i18n key of the position label within the spread. */
  position?: string;
}

export interface Reading {
  id: string;
  spreadType: SpreadType;
  cards: DrawnCard[];
  question?: string;
  aiInterpretation?: string;
  createdAt: Date;
}
