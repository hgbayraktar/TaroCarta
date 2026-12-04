import type { SpreadType } from './Reading';

export interface JournalCard {
  id: string;
  isReversed: boolean;
  /** i18n key of the position label within the spread. */
  position?: string;
}

export interface JournalEntry {
  id: string;
  readingId: string;
  cardIds: string[];
  note: string;
  mood?: string;
  createdAt: Date;
  spreadType?: SpreadType;
  cards?: JournalCard[];
  interpretation?: string;
  question?: string;
  language?: string;
}
