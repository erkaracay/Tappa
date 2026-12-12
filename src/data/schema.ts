import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Local, offline-first schema. Every row has a uuid id, updated_at and a
 * soft-delete flag so the Supabase sync (later PR) can merge both phones.
 * Bump `migrations` by appending; never edit an old step.
 */
const migrations: string[] = [
  `
  CREATE TABLE trips (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    start_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE days (
    id TEXT PRIMARY KEY NOT NULL,
    trip_id TEXT NOT NULL REFERENCES trips(id),
    idx INTEGER NOT NULL,
    city TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE places (
    id TEXT PRIMARY KEY NOT NULL,
    trip_id TEXT NOT NULL REFERENCES trips(id),
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    day_id TEXT REFERENCES days(id),
    time TEXT,
    sort REAL NOT NULL DEFAULT 0,
    visited_by TEXT,
    visited_at TEXT,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX places_day ON places(day_id);
  CREATE TABLE notes (
    id TEXT PRIMARY KEY NOT NULL,
    place_id TEXT NOT NULL REFERENCES places(id),
    by TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX notes_place ON notes(place_id);
  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT
  );
  `,
];

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let v = row?.user_version ?? 0;
  while (v < migrations.length) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migrations[v]);
    });
    v += 1;
    await db.execAsync(`PRAGMA user_version = ${v}`);
  }
}
