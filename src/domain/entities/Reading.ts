import type { TarotCard } from './TarotCard';

export type SpreadType =
  | 'daily' | 'single' | 'three_card' | 'celtic_cross' | 'relationship'
  | 'love' | 'soulmate' | 'ex_lover' | 'marriage' | 'career' | 'money' | 'decision' | 'horseshoe'
  | 'pentagram' | 'new_moon' | 'full_moon' | 'zodiac' | 'mind_body_spirit' | 'self_discovery'
  | 'shadow_work' | 'life_path' | 'dream' | 'weekly' | 'monthly' | 'year_ahead';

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
