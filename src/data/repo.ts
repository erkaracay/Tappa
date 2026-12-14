import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import type { PersonId } from '@/theme/tokens';

// ---------- change notification ----------
// Writes go through this module and bump a version; hooks re-read on change.
type Listener = () => void;
const listeners = new Set<Listener>();
function changed() {
  listeners.forEach((l) => l());
}
export const notifyChange = changed;
/** Subscribe to local writes (used by the sync engine). */
export function onLocalChange(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export function useDbVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const l = () => setV((x) => x + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return v;
}

const now = () => new Date().toISOString();

// ---------- types ----------
export type Trip = { id: string; name: string; start_date: string | null };
export type Day = { id: string; trip_id: string; idx: number; city: string };
export type Place = {
  id: string;
  trip_id: string;
  name: string;
  city: string;
  day_id: string | null;
  time: string | null;
  sort: number;
  visited_by: PersonId | null;
  visited_at: string | null;
  created_by: PersonId;
  lat: number | null;
  lng: number | null;
  address: string | null;
  google_place_id: string | null;
};
export type NoteRow = { id: string; place_id: string; by: PersonId; text: string };
export type PlaceWithNotes = Place & { notes: NoteRow[] };

/** A trip's cities, in day order. */
export function citiesOf(days: Pick<Day, 'city'>[]) {
  return [...new Set(days.map((d) => d.city))];
}

export type CityPlan = { city: string; days: number };

/** Suggested first trip, offered on the new trip screen. */
export const ITALY_PRESET: CityPlan[] = [
  { city: 'Roma', days: 3 },
  { city: 'Floransa', days: 2 },
  { city: 'Venedik', days: 2 },
];

/**
 * Old installs synced a single trip under global settings keys. Move those to
 * per-trip keys so several trips can sit side by side.
 */
export async function upgradeSettings(db: SQLiteDatabase) {
  const legacy = await getSetting(db, 'sync_trip');
  if (!legacy) return;
  const moves: [string, string][] = [
    ['invite_code', `invite:${legacy}`],
    ['sync_last_push', `push:${legacy}`],
    ['sync_last_ok', `last_ok:${legacy}`],
  ];
  for (const t of ['days', 'places', 'notes', 'tickets', 'ticket_files']) moves.push([`sync_pull_${t}`, `pull:${t}:${legacy}`]);
  await db.withTransactionAsync(async () => {
    for (const [from, to] of moves) {
      await db.runAsync('UPDATE OR REPLACE settings SET key = ? WHERE key = ?', to, from);
    }
    await db.runAsync("INSERT OR IGNORE INTO settings (key, value) VALUES ('current_trip', ?)", legacy);
    await db.runAsync("DELETE FROM settings WHERE key = 'sync_trip'");
  });
}

/** Create a trip with its cities and day counts, and open it. */
export async function createTrip(db: SQLiteDatabase, name: string, plan: CityPlan[], startDate: string | null) {
  const id = randomUUID();
  const ts = now();
  await db.withTransactionAsync(async () => {
    await db.runAsync('INSERT INTO trips (id, name, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', id, name.trim(), startDate, ts, ts);
    let idx = 0;
    for (const { city, days } of plan) {
      for (let i = 0; i < days; i++) {
        await db.runAsync('INSERT INTO days (id, trip_id, idx, city, updated_at) VALUES (?, ?, ?, ?, ?)', randomUUID(), id, idx++, city.trim(), ts);
      }
    }
    await db.runAsync("INSERT INTO settings (key, value) VALUES ('current_trip', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", id);
  });
  changed();
  return id;
}

export async function renameTrip(db: SQLiteDatabase, tripId: string, name: string) {
  await db.runAsync('UPDATE trips SET name = ?, updated_at = ? WHERE id = ?', name.trim(), now(), tripId);
  changed();
}

/**
 * Remove a trip from this phone only. If it is shared, the other phone and
 * the server keep it, and it does not come back here.
 */
export async function removeTripLocally(db: SQLiteDatabase, tripId: string) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM ticket_files WHERE ticket_id IN (SELECT id FROM tickets WHERE trip_id = ?)', tripId);
    await db.runAsync('DELETE FROM tickets WHERE trip_id = ?', tripId);
    await db.runAsync('DELETE FROM notes WHERE place_id IN (SELECT id FROM places WHERE trip_id = ?)', tripId);
    await db.runAsync('DELETE FROM places WHERE trip_id = ?', tripId);
    await db.runAsync('DELETE FROM days WHERE trip_id = ?', tripId);
    await db.runAsync('DELETE FROM trips WHERE id = ?', tripId);
    await db.runAsync("DELETE FROM settings WHERE key LIKE ? OR (key = 'current_trip' AND value = ?)", `%:${tripId}`, tripId);
    // So a paired phone does not bring it back from the server.
    await db.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, '1')", `gone:${tripId}`);
  });
  changed();
}

// ---------- reads ----------
export type TripSummary = Trip & { days: number; cities: string; shared: number };

/** All trips on this phone, soonest first; undated ones last. */
export async function getTrips(db: SQLiteDatabase) {
  return db.getAllAsync<TripSummary>(
    `SELECT t.id, t.name, t.start_date,
       (SELECT COUNT(*) FROM days d WHERE d.trip_id = t.id AND d.deleted = 0) AS days,
       (SELECT group_concat(city, '|') FROM (SELECT city, MIN(idx) AS i FROM days d WHERE d.trip_id = t.id AND d.deleted = 0 GROUP BY city ORDER BY i)) AS cities,
       EXISTS (SELECT 1 FROM settings s WHERE s.key = 'invite:' || t.id) AS shared
     FROM trips t ORDER BY t.start_date IS NULL, t.start_date, t.created_at`,
  );
}

export async function getDays(db: SQLiteDatabase, tripId: string) {
  return db.getAllAsync<Day>('SELECT id, trip_id, idx, city FROM days WHERE trip_id = ? AND deleted = 0 ORDER BY idx', tripId);
}

async function attachNotes(db: SQLiteDatabase, places: Place[]): Promise<PlaceWithNotes[]> {
  if (!places.length) return [];
  const ids = places.map((p) => p.id);
  const notes = await db.getAllAsync<NoteRow>(
    `SELECT id, place_id, by, text FROM notes WHERE deleted = 0 AND place_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at`,
    ...ids,
  );
  return places.map((p) => ({ ...p, notes: notes.filter((n) => n.place_id === p.id) }));
}

const PLACE_COLS = 'id, trip_id, name, city, day_id, time, sort, visited_by, visited_at, created_by, lat, lng, address, google_place_id';

/** Stops of a day: timed ones by time, untimed after, by manual order. */
export async function getDayPlaces(db: SQLiteDatabase, dayId: string) {
  const rows = await db.getAllAsync<Place>(
    `SELECT ${PLACE_COLS} FROM places WHERE day_id = ? AND deleted = 0
     ORDER BY time IS NULL, time, sort, created_at`,
    dayId,
  );
  return attachNotes(db, rows);
}

/** Places not on any day yet. */
export async function getWishlist(db: SQLiteDatabase, tripId: string) {
  const rows = await db.getAllAsync<Place>(
    `SELECT ${PLACE_COLS} FROM places WHERE trip_id = ? AND day_id IS NULL AND deleted = 0 ORDER BY city, sort, created_at`,
    tripId,
  );
  return attachNotes(db, rows);
}

export async function getPlace(db: SQLiteDatabase, id: string) {
  const p = await db.getFirstAsync<Place>(`SELECT ${PLACE_COLS} FROM places WHERE id = ?`, id);
  return p ? (await attachNotes(db, [p]))[0] : null;
}

export async function countByDay(db: SQLiteDatabase, tripId: string) {
  const rows = await db.getAllAsync<{ day_id: string; n: number; done: number }>(
    `SELECT day_id, COUNT(*) AS n, SUM(visited_by IS NOT NULL) AS done FROM places
     WHERE trip_id = ? AND day_id IS NOT NULL AND deleted = 0 GROUP BY day_id`,
    tripId,
  );
  return Object.fromEntries(rows.map((r) => [r.day_id, r]));
}

export async function getSetting(db: SQLiteDatabase, key: string) {
  return (await db.getFirstAsync<{ value: string | null }>('SELECT value FROM settings WHERE key = ?', key))?.value ?? null;
}

// ---------- writes ----------
export async function setSetting(db: SQLiteDatabase, key: string, value: string | null) {
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
  changed();
}

export async function setStartDate(db: SQLiteDatabase, tripId: string, date: string | null) {
  await db.runAsync('UPDATE trips SET start_date = ?, updated_at = ? WHERE id = ?', date, now(), tripId);
  changed();
}

/** Change how many days a city gets, keeping city order. Places on removed days go back to the wishlist. */
export async function setCityDays(db: SQLiteDatabase, tripId: string, city: string, count: number) {
  const ts = now();
  await db.withTransactionAsync(async () => {
    const days = await getDays(db, tripId);
    const mine = days.filter((d) => d.city === city);
    if (count > mine.length) {
      for (let i = mine.length; i < count; i++) {
        await db.runAsync('INSERT INTO days (id, trip_id, idx, city, updated_at) VALUES (?, ?, ?, ?, ?)', randomUUID(), tripId, 9999, city, ts);
      }
    } else {
      for (const d of mine.slice(count)) {
        await db.runAsync('UPDATE places SET day_id = NULL, time = NULL, updated_at = ? WHERE day_id = ?', ts, d.id);
        await db.runAsync('UPDATE days SET deleted = 1, updated_at = ? WHERE id = ?', ts, d.id);
      }
    }
    // Renumber: cities in their trip order, days within a city by old idx.
    const all = await getDays(db, tripId);
    const order = citiesOf([...days, { city }]);
    all.sort((a, b) => order.indexOf(a.city) - order.indexOf(b.city) || a.idx - b.idx);
    for (let i = 0; i < all.length; i++) {
      if (all[i].idx !== i) await db.runAsync('UPDATE days SET idx = ?, updated_at = ? WHERE id = ?', i, ts, all[i].id);
    }
  });
  changed();
}

export type GeoInput = { lat: number; lng: number; address: string | null; google_place_id: string | null } | null;

export type PlaceInput = {
  name: string;
  city: string;
  day_id: string | null;
  time: string | null;
  note?: string;
  geo?: GeoInput;
};

async function setGeo(db: SQLiteDatabase, id: string, geo: GeoInput | undefined) {
  if (geo === undefined) return;
  await db.runAsync(
    'UPDATE places SET lat = ?, lng = ?, address = ?, google_place_id = ? WHERE id = ?',
    geo?.lat ?? null,
    geo?.lng ?? null,
    geo?.address ?? null,
    geo?.google_place_id ?? null,
    id,
  );
}

export async function addPlace(db: SQLiteDatabase, tripId: string, by: PersonId, input: PlaceInput) {
  const id = randomUUID();
  const ts = now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO places (id, trip_id, name, city, day_id, time, sort, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      tripId,
      input.name.trim(),
      input.city,
      input.day_id,
      input.time,
      Date.now(),
      by,
      ts,
      ts,
    );
    await setGeo(db, id, input.geo);
    if (input.note?.trim()) {
      await db.runAsync('INSERT INTO notes (id, place_id, by, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', randomUUID(), id, by, input.note.trim(), ts, ts);
    }
  });
  changed();
  return id;
}

export async function updatePlace(db: SQLiteDatabase, id: string, input: Omit<PlaceInput, 'note'>) {
  await setGeo(db, id, input.geo);
  await db.runAsync(
    'UPDATE places SET name = ?, city = ?, day_id = ?, time = ?, updated_at = ? WHERE id = ?',
    input.name.trim(),
    input.city,
    input.day_id,
    input.time,
    now(),
    id,
  );
  changed();
}

export async function movePlace(db: SQLiteDatabase, id: string, dayId: string | null) {
  await db.runAsync('UPDATE places SET day_id = ?, time = CASE WHEN ? IS NULL THEN NULL ELSE time END, updated_at = ? WHERE id = ?', dayId, dayId, now(), id);
  changed();
}

export async function deletePlace(db: SQLiteDatabase, id: string) {
  await db.runAsync('UPDATE places SET deleted = 1, updated_at = ? WHERE id = ?', now(), id);
  changed();
}

export async function toggleVisited(db: SQLiteDatabase, id: string, by: PersonId) {
  const p = await db.getFirstAsync<{ visited_by: string | null }>('SELECT visited_by FROM places WHERE id = ?', id);
  const on = !p?.visited_by;
  await db.runAsync('UPDATE places SET visited_by = ?, visited_at = ?, updated_at = ? WHERE id = ?', on ? by : null, on ? now() : null, now(), id);
  changed();
}

export async function addNote(db: SQLiteDatabase, placeId: string, by: PersonId, text: string) {
  if (!text.trim()) return;
  const ts = now();
  await db.runAsync('INSERT INTO notes (id, place_id, by, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', randomUUID(), placeId, by, text.trim(), ts, ts);
  changed();
}

export async function deleteNote(db: SQLiteDatabase, id: string) {
  await db.runAsync('UPDATE notes SET deleted = 1, updated_at = ? WHERE id = ?', now(), id);
  changed();
}

// ---------- hook ----------
/**
 * Run an async read and re-run it whenever anything is written.
 * `deps` should list the read's inputs.
 */
export function useLive<T>(read: () => Promise<T>, deps: unknown[]): T | undefined {
  const v = useDbVersion();
  const [data, setData] = useState<T>();
  useEffect(() => {
    let alive = true;
    read().then((d) => {
      if (alive) setData(d);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, ...deps]);
  return data;
}

// ---------- route cache ----------
export async function readRouteCache<T>(db: SQLiteDatabase, key: string) {
  const r = await db.getFirstAsync<{ json: string; fetched_at: string }>('SELECT json, fetched_at FROM route_cache WHERE key = ?', key);
  return r ? { value: JSON.parse(r.json) as T, fetchedAt: r.fetched_at } : null;
}

export async function writeRouteCache(db: SQLiteDatabase, key: string, value: unknown) {
  await db.runAsync(
    'INSERT INTO route_cache (key, json, fetched_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json, fetched_at = excluded.fetched_at',
    key,
    JSON.stringify(value),
    now(),
  );
}

/** The place of a stay (konaklama) ticket in this city that has a location, if any. */
export async function getStay(db: SQLiteDatabase, tripId: string, city: string) {
  const p = await db.getFirstAsync<Place>(
    `SELECT ${PLACE_COLS.split(', ').map((c) => `p.${c}`).join(', ')} FROM tickets t JOIN places p ON p.id = t.place_id
     WHERE t.trip_id = ? AND t.kind = 'konaklama' AND t.deleted = 0 AND p.deleted = 0 AND p.city = ? AND p.lat IS NOT NULL
     ORDER BY t.created_at LIMIT 1`,
    tripId,
    city,
  );
  return p ? { ...p, notes: [] } : null;
}
