import type { JournalEntry } from '../domain/entities/JournalEntry';
import type { CardSuit } from '../domain/entities/TarotCard';
import { cardRepository } from '../data/repositories/CardRepository';

export interface JournalInsights {
  readings: number;
  cardsDrawn: number;
  topCards: { id: string; nameKey: string; count: number }[];
  dominantSuit: CardSuit | null;
  reversedPct: number;
}

/** Aggregates the user's journal into simple, free-to-compute statistics. */
export function computeInsights(entries: JournalEntry[]): JournalInsights {
  const cardCounts = new Map<string, number>();
  const suitCounts = new Map<CardSuit, number>();
  let drawn = 0;
  let reversed = 0;

  for (const entry of entries) {
    const cards = entry.cards ?? entry.cardIds.map((id) => ({ id, isReversed: false }));
    for (const c of cards) {
      const card = cardRepository.getCardById(c.id);
      if (!card) continue;
      drawn++;
      if (c.isReversed) reversed++;
      cardCounts.set(card.id, (cardCounts.get(card.id) ?? 0) + 1);
      suitCounts.set(card.suit, (suitCounts.get(card.suit) ?? 0) + 1);
    }
  }

  const topCards = [...cardCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, count]) => ({ id, count, nameKey: cardRepository.getCardById(id)!.nameKey }));
  const dominant = [...suitCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  return {
    readings: entries.length,
    cardsDrawn: drawn,
    topCards,
    dominantSuit: dominant ? dominant[0] : null,
    reversedPct: drawn ? Math.round((reversed / drawn) * 100) : 0,
  };
}
