import type { JournalEntry } from '../entities/JournalEntry';

export interface IJournalRepository {
  saveEntry(entry: JournalEntry): Promise<void>;
  updateNote(id: string, note: string, mood?: string): Promise<void>;
  getEntries(limit?: number): Promise<JournalEntry[]>;
  getEntryById(id: string): Promise<JournalEntry | undefined>;
  getEntryByReadingId(readingId: string): Promise<JournalEntry | undefined>;
  deleteEntry(id: string): Promise<void>;
}
