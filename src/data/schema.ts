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
  // 2: ticket wallet. Files are copied into the app's documents folder so
  // they open offline; remote_path is for the Supabase Storage copy later.
  `
  CREATE TABLE tickets (
    id TEXT PRIMARY KEY NOT NULL,
    trip_id TEXT NOT NULL REFERENCES trips(id),
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    day_id TEXT REFERENCES days(id),
    place_id TEXT REFERENCES places(id),
    time TEXT,
    origin TEXT,
    destination TEXT,
    arrive_time TEXT,
    code TEXT,
    seat TEXT,
    extra TEXT,
    note TEXT,
    note_by TEXT,
    used_by TEXT,
    used_at TEXT,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX tickets_day ON tickets(day_id);
  CREATE TABLE ticket_files (
    id TEXT PRIMARY KEY NOT NULL,
    ticket_id TEXT NOT NULL REFERENCES tickets(id),
    uri TEXT NOT NULL,
    name TEXT NOT NULL,
    mime TEXT NOT NULL,
    remote_path TEXT,
    created_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX ticket_files_ticket ON ticket_files(ticket_id);
  `,
  // 3: map location of places, and the last transit answer per leg so it
  // still shows with no internet.
  `
  ALTER TABLE places ADD COLUMN lat REAL;
  ALTER TABLE places ADD COLUMN lng REAL;
  ALTER TABLE places ADD COLUMN address TEXT;
  ALTER TABLE places ADD COLUMN google_place_id TEXT;
  CREATE TABLE route_cache (
    key TEXT PRIMARY KEY NOT NULL,
    json TEXT NOT NULL,
    fetched_at TEXT NOT NULL
  );
  `,
  // 4: sync bookkeeping for ticket files.
  `
  ALTER TABLE ticket_files ADD COLUMN updated_at TEXT;
  UPDATE ticket_files SET updated_at = created_at;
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
