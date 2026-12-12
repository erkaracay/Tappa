import { File } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { ensureSession, supabase } from '@/lib/supabase';
import type { PersonId } from '@/theme/tokens';
import { ticketDir } from './files';
import { getSetting, notifyChange, setSetting } from './repo';

/**
 * Offline-first sync with Supabase. Every write stays local first; when there
 * is internet the phone pushes rows changed since the last push, then pulls
 * rows the server stamped after the last pull. Last write (updated_at) wins,
 * on both sides. Ticket files go to a private Storage bucket.
 */

type Spec = {
  table: string;
  cols: string[];
  /** Local SELECT of rows changed since ? for trip ?, returning `cols`. */
  changed: string;
  bools?: string[];
  times?: string[];
};

const specs: Spec[] = [
  {
    table: 'days',
    cols: ['id', 'trip_id', 'idx', 'city', 'updated_at', 'deleted'],
    changed: 'SELECT id, trip_id, idx, city, updated_at, deleted FROM days WHERE trip_id = ? AND updated_at > ?',
    bools: ['deleted'],
    times: ['updated_at'],
  },
  {
    table: 'places',
    cols: [
      'id', 'trip_id', 'name', 'city', 'day_id', 'time', 'sort', 'visited_by', 'visited_at', 'created_by', 'created_at',
      'lat', 'lng', 'address', 'google_place_id', 'updated_at', 'deleted',
    ],
    changed: `SELECT id, trip_id, name, city, day_id, time, sort, visited_by, visited_at, created_by, created_at,
      lat, lng, address, google_place_id, updated_at, deleted FROM places WHERE trip_id = ? AND updated_at > ?`,
    bools: ['deleted'],
    times: ['visited_at', 'created_at', 'updated_at'],
  },
  {
    table: 'notes',
    cols: ['id', 'trip_id', 'place_id', 'by', 'text', 'created_at', 'updated_at', 'deleted'],
    changed: `SELECT n.id, p.trip_id, n.place_id, n.by, n.text, n.created_at, n.updated_at, n.deleted
      FROM notes n JOIN places p ON p.id = n.place_id WHERE p.trip_id = ? AND n.updated_at > ?`,
    bools: ['deleted'],
    times: ['created_at', 'updated_at'],
  },
  {
    table: 'tickets',
    cols: [
      'id', 'trip_id', 'kind', 'title', 'day_id', 'place_id', 'time', 'origin', 'destination', 'arrive_time', 'code', 'seat',
      'extra', 'note', 'note_by', 'used_by', 'used_at', 'created_by', 'created_at', 'updated_at', 'deleted',
    ],
    changed: `SELECT id, trip_id, kind, title, day_id, place_id, time, origin, destination, arrive_time, code, seat,
      extra, note, note_by, used_by, used_at, created_by, created_at, updated_at, deleted FROM tickets WHERE trip_id = ? AND updated_at > ?`,
    bools: ['deleted'],
    times: ['used_at', 'created_at', 'updated_at'],
  },
  {
    table: 'ticket_files',
    cols: ['id', 'trip_id', 'ticket_id', 'name', 'mime', 'remote_path', 'created_at', 'updated_at', 'deleted'],
    changed: `SELECT f.id, t.trip_id, f.ticket_id, f.name, f.mime, f.remote_path, f.created_at, f.updated_at, f.deleted
      FROM ticket_files f JOIN tickets t ON t.id = f.ticket_id WHERE t.trip_id = ? AND f.updated_at > ?`,
    bools: ['deleted'],
    times: ['created_at', 'updated_at'],
  },
];

const EPOCH = '1970-01-01T00:00:00.000Z';
const iso = (v: string | null) => (v ? new Date(v).toISOString() : null);
const now = () => new Date().toISOString();

type Row = Record<string, unknown>;

function toRemote(spec: Spec, r: Row): Row {
  const o: Row = {};
  for (const c of spec.cols) o[c] = spec.bools?.includes(c) ? !!r[c] : r[c];
  return o;
}

function toLocal(spec: Spec, r: Row): Row {
  const o: Row = {};
  for (const c of spec.cols) {
    let v = r[c];
    if (spec.bools?.includes(c)) v = v ? 1 : 0;
    else if (spec.times?.includes(c)) v = iso(v as string | null);
    o[c] = v ?? null;
  }
  return o;
}

// ---------- files ----------

async function uploadPendingFiles(db: SQLiteDatabase, tripId: string) {
  if (Platform.OS === 'web') return;
  const pending = await db.getAllAsync<{ id: string; uri: string; name: string; mime: string }>(
    `SELECT f.id, f.uri, f.name, f.mime FROM ticket_files f JOIN tickets t ON t.id = f.ticket_id
     WHERE t.trip_id = ? AND f.remote_path IS NULL AND f.deleted = 0 AND f.uri != ''`,
    tripId,
  );
  for (const f of pending) {
    const ext = f.name.includes('.') ? f.name.slice(f.name.lastIndexOf('.')) : '';
    const path = `${tripId}/${f.id}${ext}`;
    const body = await new File(f.uri).arrayBuffer();
    const { error } = await supabase().storage.from('tickets').upload(path, body, { contentType: f.mime, upsert: true });
    if (error) throw error;
    await db.runAsync('UPDATE ticket_files SET remote_path = ?, updated_at = ? WHERE id = ?', path, now(), f.id);
  }
}

async function downloadMissingFiles(db: SQLiteDatabase) {
  if (Platform.OS === 'web') return 0;
  const missing = await db.getAllAsync<{ id: string; name: string; remote_path: string }>(
    "SELECT id, name, remote_path FROM ticket_files WHERE uri = '' AND remote_path IS NOT NULL AND deleted = 0",
  );
  let n = 0;
  for (const f of missing) {
    const { data, error } = await supabase().storage.from('tickets').createSignedUrl(f.remote_path, 600);
    if (error || !data) continue;
    const ext = f.name.includes('.') ? f.name.slice(f.name.lastIndexOf('.')) : '';
    const dest = new File(ticketDir(), `${f.id}${ext}`);
    if (dest.exists) dest.delete();
    const got = await File.downloadFileAsync(data.signedUrl, dest);
    await db.runAsync('UPDATE ticket_files SET uri = ? WHERE id = ?', got.uri, f.id);
    n++;
  }
  return n;
}

// ---------- push / pull ----------

async function push(db: SQLiteDatabase, tripId: string) {
  await uploadPendingFiles(db, tripId);
  const since = (await getSetting(db, 'sync_last_push')) ?? EPOCH;
  const started = now();
  const trip = await db.getFirstAsync<{ name: string; start_date: string | null; updated_at: string }>(
    'SELECT name, start_date, updated_at FROM trips WHERE id = ? AND updated_at > ?',
    tripId,
    since,
  );
  if (trip) {
    const { error } = await supabase().from('trips').update(trip).eq('id', tripId);
    if (error) throw error;
  }
  for (const spec of specs) {
    const rows = await db.getAllAsync<Row>(spec.changed, tripId, since);
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200).map((r) => toRemote(spec, r));
      const { error } = await supabase().from(spec.table).upsert(chunk, { onConflict: 'id' });
      if (error) throw error;
    }
  }
  await setSetting(db, 'sync_last_push', started);
}

async function pull(db: SQLiteDatabase, tripId: string) {
  let changed = 0;
  const { data: t, error: te } = await supabase().from('trips').select('name, start_date, updated_at').eq('id', tripId).single();
  if (te) throw te;
  const localTrip = await db.getFirstAsync<{ updated_at: string }>('SELECT updated_at FROM trips WHERE id = ?', tripId);
  if (t && (!localTrip || Date.parse(t.updated_at) > Date.parse(localTrip.updated_at))) {
    await db.runAsync('UPDATE trips SET name = ?, start_date = ?, updated_at = ? WHERE id = ?', t.name, t.start_date, iso(t.updated_at), tripId);
    changed++;
  }
  for (const spec of specs) {
    const key = `sync_pull_${spec.table}`;
    let since = (await getSetting(db, key)) ?? EPOCH;
    for (;;) {
      const { data, error } = await supabase()
        .from(spec.table)
        .select([...spec.cols, 'server_ts'].join(','))
        .eq('trip_id', tripId)
        .gt('server_ts', since)
        .order('server_ts')
        .limit(500);
      if (error) throw error;
      const rows = (data ?? []) as unknown as Row[];
      for (const remote of rows) {
        const r = toLocal(spec, remote);
        const local = await db.getFirstAsync<{ updated_at: string | null }>(`SELECT updated_at FROM ${spec.table} WHERE id = ?`, r.id as string);
        if (local?.updated_at && Date.parse(local.updated_at) >= Date.parse(r.updated_at as string)) continue;
        const cols = spec.table === 'ticket_files' ? spec.cols.filter((c) => c !== 'trip_id') : spec.table === 'notes' ? spec.cols.filter((c) => c !== 'trip_id') : spec.cols;
        const insertCols = spec.table === 'ticket_files' ? [...cols, 'uri'] : cols;
        const values = insertCols.map((c) => (c === 'uri' ? '' : r[c]));
        const update = cols.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ');
        await db.runAsync(
          `INSERT INTO ${spec.table} (${insertCols.join(', ')}) VALUES (${insertCols.map(() => '?').join(', ')})
           ON CONFLICT(id) DO UPDATE SET ${update}`,
          ...(values as (string | number | null)[]),
        );
        changed++;
      }
      if (rows.length) {
        since = rows[rows.length - 1].server_ts as string;
        await setSetting(db, key, since);
      }
      if (rows.length < 500) break;
    }
  }
  changed += await downloadMissingFiles(db);
  return changed;
}

// ---------- public API ----------

export async function syncedTripId(db: SQLiteDatabase) {
  return getSetting(db, 'sync_trip');
}

let running: Promise<void> | null = null;

/** Push then pull. Concurrent calls share one run. */
export function syncNow(db: SQLiteDatabase): Promise<void> {
  running ??= (async () => {
    try {
      const tripId = await syncedTripId(db);
      if (!tripId) return;
      await ensureSession();
      await push(db, tripId);
      const changed = await pull(db, tripId);
      await setSetting(db, 'sync_last_ok', now());
      if (changed) notifyChange();
    } finally {
      running = null;
    }
  })();
  return running;
}

/** Put this phone's trip on the server and get the invite code. */
export async function shareTrip(db: SQLiteDatabase, person: PersonId) {
  await ensureSession();
  const trip = (await db.getFirstAsync<{ id: string; name: string; start_date: string | null; updated_at: string }>(
    'SELECT id, name, start_date, updated_at FROM trips LIMIT 1',
  ))!;
  const { data, error } = await supabase().rpc('share_trip', {
    p_id: trip.id,
    p_name: trip.name,
    p_start: trip.start_date,
    p_updated_at: trip.updated_at,
    p_person: person,
  });
  if (error) throw error;
  await setSetting(db, 'invite_code', data as string);
  await setSetting(db, 'sync_last_push', EPOCH);
  await setSetting(db, 'sync_trip', trip.id);
  await syncNow(db);
  return data as string;
}

/**
 * Join the other phone's trip with its code. Anything already added on this
 * phone moves into the joined trip (to the wishlist, since days differ).
 */
export async function joinTrip(db: SQLiteDatabase, code: string, person: PersonId) {
  await ensureSession();
  const { data, error } = await supabase().rpc('join_trip', { p_code: code.trim(), p_person: person });
  if (error) throw error;
  const remote = (data as { id: string; name: string; start_date: string | null; updated_at: string; invite_code: string }[])[0];
  const old = await db.getFirstAsync<{ id: string }>('SELECT id FROM trips LIMIT 1');
  const ts = now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO trips (id, name, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING',
      remote.id,
      remote.name,
      remote.start_date,
      ts,
      iso(remote.updated_at),
    );
    if (old && old.id !== remote.id) {
      await db.runAsync('UPDATE places SET trip_id = ?, day_id = NULL, time = NULL, updated_at = ? WHERE trip_id = ?', remote.id, ts, old.id);
      await db.runAsync('UPDATE tickets SET trip_id = ?, day_id = NULL, place_id = NULL, updated_at = ? WHERE trip_id = ?', remote.id, ts, old.id);
      await db.runAsync('DELETE FROM days WHERE trip_id = ?', old.id);
      await db.runAsync('DELETE FROM trips WHERE id = ?', old.id);
    }
    await db.runAsync("DELETE FROM settings WHERE key LIKE 'sync_pull_%'");
  });
  await setSetting(db, 'invite_code', remote.invite_code);
  await setSetting(db, 'sync_last_push', EPOCH);
  await setSetting(db, 'sync_trip', remote.id);
  await syncNow(db);
  notifyChange();
}

/** Live updates: any change on the other phone triggers a sync here. */
export function subscribe(tripId: string, onChange: () => void) {
  const ch = supabase().channel(`trip-${tripId}`);
  for (const s of specs) {
    ch.on('postgres_changes', { event: '*', schema: 'public', table: s.table, filter: `trip_id=eq.${tripId}` }, onChange);
  }
  ch.on('postgres_changes', { event: '*', schema: 'public', table: 'trips', filter: `id=eq.${tripId}` }, onChange);
  ch.subscribe();
  return () => {
    supabase().removeChannel(ch);
  };
}
