import type { IJournalRepository } from '../../domain/repositories/IJournalRepository';
import type { JournalCard, JournalEntry } from '../../domain/entities/JournalEntry';
import type { SpreadType } from '../../domain/entities/Reading';
import { getDatabase } from '../local/database';

interface JournalRow {
  id: string;
  reading_id: string;
  card_ids_json: string;
  note: string;
  mood: string | null;
  created_at: number;
  spread_type: string | null;
  cards_json: string | null;
  interpretation: string | null;
  question: string | null;
  language: string | null;
}

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function toEntry(row: JournalRow): JournalEntry {
  const cardIds = parseJson<string[]>(row.card_ids_json, []);
  const cards = parseJson<JournalCard[] | undefined>(row.cards_json, undefined);
  return {
    id: row.id,
    readingId: row.reading_id,
    cardIds,
    note: row.note,
    mood: row.mood ?? undefined,
    createdAt: new Date(row.created_at),
    spreadType: (row.spread_type as SpreadType | null) ?? undefined,
    cards: cards ?? cardIds.map((id) => ({ id, isReversed: false })),
    interpretation: row.interpretation ?? undefined,
    question: row.question ?? undefined,
    language: row.language ?? undefined,
  };
}

export class JournalRepository implements IJournalRepository {
  async saveEntry(entry: JournalEntry): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO journal_entries
       (id, reading_id, card_ids_json, note, mood, created_at,
        spread_type, cards_json, interpretation, question, language)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.id,
        entry.readingId,
        JSON.stringify(entry.cardIds),
        entry.note,
        entry.mood ?? null,
        entry.createdAt.getTime(),
        entry.spreadType ?? null,
        entry.cards ? JSON.stringify(entry.cards) : null,
        entry.interpretation ?? null,
        entry.question ?? null,
        entry.language ?? 'en',
      ]
    );
  }

  async updateNote(id: string, note: string, mood?: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE journal_entries SET note = ?, mood = ? WHERE id = ?', [
      note,
      mood ?? null,
      id,
    ]);
  }

  async getEntries(limit: number = 100): Promise<JournalEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<JournalRow>(
      'SELECT * FROM journal_entries ORDER BY created_at DESC LIMIT ?',
      [limit]
    );
    return rows.map(toEntry);
  }

  async getEntryById(id: string): Promise<JournalEntry | undefined> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<JournalRow>('SELECT * FROM journal_entries WHERE id = ?', [
      id,
    ]);
    return row ? toEntry(row) : undefined;
  }

  async getEntryByReadingId(readingId: string): Promise<JournalEntry | undefined> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<JournalRow>(
      'SELECT * FROM journal_entries WHERE reading_id = ?',
      [readingId]
    );
    return row ? toEntry(row) : undefined;
  }

  async deleteEntry(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM journal_entries WHERE id = ?', [id]);
  }
}

export const journalRepository = new JournalRepository();
