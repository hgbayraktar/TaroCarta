import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('tarocarta.db');
      await initializeSchema(db);
      return db;
    })().catch((err: unknown) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

const JOURNAL_MIGRATION_COLUMNS: { name: string; definition: string }[] = [
  { name: 'spread_type', definition: 'TEXT' },
  { name: 'cards_json', definition: 'TEXT' },
  { name: 'interpretation', definition: 'TEXT' },
  { name: 'question', definition: 'TEXT' },
  { name: 'language', definition: "TEXT DEFAULT 'en'" },
];

async function initializeSchema(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS readings (
      id TEXT PRIMARY KEY,
      spread_type TEXT NOT NULL,
      cards_json TEXT NOT NULL,
      question TEXT,
      ai_interpretation TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      reading_id TEXT NOT NULL,
      card_ids_json TEXT NOT NULL,
      note TEXT NOT NULL,
      mood TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  const columns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(journal_entries)');
  const existing = new Set(columns.map((c) => c.name));
  for (const column of JOURNAL_MIGRATION_COLUMNS) {
    if (!existing.has(column.name)) {
      await database.execAsync(
        `ALTER TABLE journal_entries ADD COLUMN ${column.name} ${column.definition}`
      );
    }
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
