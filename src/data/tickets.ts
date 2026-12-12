import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { PersonId } from '@/theme/tokens';
import { notifyChange } from './repo';

export const TICKET_KINDS = {
  tren: { label: 'Tren', title: 'Tren bileti', transport: true, tear: 'Bindik, koçanı kopar' },
  ucak: { label: 'Uçak', title: 'Uçak bileti', transport: true, tear: 'Bindik, koçanı kopar' },
  otobus: { label: 'Otobüs', title: 'Otobüs bileti', transport: true, tear: 'Bindik, koçanı kopar' },
  giris: { label: 'Müze, giriş', title: 'Giriş bileti', transport: false, tear: 'Girdik, koçanı kopar' },
  restoran: { label: 'Restoran', title: 'Rezervasyon', transport: false, tear: 'Geldik, koçanı kopar' },
  konaklama: { label: 'Konaklama', title: 'Konaklama', transport: false, tear: 'Yerleştik, koçanı kopar' },
  diger: { label: 'Diğer', title: 'Bilet', transport: false, tear: 'Kullandık, koçanı kopar' },
} as const;

export type TicketKind = keyof typeof TICKET_KINDS;

export type Ticket = {
  id: string;
  trip_id: string;
  kind: TicketKind;
  title: string;
  day_id: string | null;
  place_id: string | null;
  time: string | null;
  origin: string | null;
  destination: string | null;
  arrive_time: string | null;
  code: string | null;
  seat: string | null;
  extra: string | null;
  note: string | null;
  note_by: PersonId | null;
  used_by: PersonId | null;
  used_at: string | null;
};

export type TicketFile = { id: string; ticket_id: string; uri: string; name: string; mime: string };

export type TicketInput = Omit<Ticket, 'id' | 'trip_id' | 'used_by' | 'used_at'>;

const COLS =
  'id, trip_id, kind, title, day_id, place_id, time, origin, destination, arrive_time, code, seat, extra, note, note_by, used_by, used_at';

const now = () => new Date().toISOString();

export async function getTickets(db: SQLiteDatabase, tripId: string) {
  return db.getAllAsync<Ticket & { day_idx: number | null; files: number }>(
    `SELECT ${COLS.split(', ').map((c) => 't.' + c).join(', ')}, d.idx AS day_idx,
       (SELECT COUNT(*) FROM ticket_files f WHERE f.ticket_id = t.id AND f.deleted = 0) AS files
     FROM tickets t LEFT JOIN days d ON d.id = t.day_id AND d.deleted = 0
     WHERE t.trip_id = ? AND t.deleted = 0
     ORDER BY d.idx IS NULL, d.idx, t.time IS NULL, t.time, t.created_at`,
    tripId,
  );
}

export async function getTicket(db: SQLiteDatabase, id: string) {
  const t = await db.getFirstAsync<Ticket>(`SELECT ${COLS} FROM tickets WHERE id = ?`, id);
  if (!t) return null;
  const files = await db.getAllAsync<TicketFile>(
    "SELECT id, ticket_id, uri, name, mime FROM ticket_files WHERE ticket_id = ? AND deleted = 0 AND uri != '' ORDER BY created_at",
    id,
  );
  return { ...t, files };
}

/** Tickets linked to places, so a stop can show "Bileti aç". */
export async function ticketsByPlace(db: SQLiteDatabase, tripId: string) {
  const rows = await db.getAllAsync<{ id: string; place_id: string }>(
    'SELECT id, place_id FROM tickets WHERE trip_id = ? AND place_id IS NOT NULL AND deleted = 0',
    tripId,
  );
  return Object.fromEntries(rows.map((r) => [r.place_id, r.id]));
}

const clean = (v: string | null) => (v && v.trim() ? v.trim() : null);

export async function saveTicket(db: SQLiteDatabase, tripId: string, by: PersonId, input: TicketInput, id?: string) {
  const ts = now();
  const v = [
    input.kind,
    input.title.trim(),
    input.day_id,
    input.place_id,
    input.time,
    clean(input.origin),
    clean(input.destination),
    input.arrive_time,
    clean(input.code),
    clean(input.seat),
    clean(input.extra),
    clean(input.note),
    clean(input.note) ? input.note_by ?? by : null,
  ];
  if (id) {
    await db.runAsync(
      `UPDATE tickets SET kind = ?, title = ?, day_id = ?, place_id = ?, time = ?, origin = ?, destination = ?, arrive_time = ?,
       code = ?, seat = ?, extra = ?, note = ?, note_by = ?, updated_at = ? WHERE id = ?`,
      ...v,
      ts,
      id,
    );
  } else {
    id = randomUUID();
    await db.runAsync(
      `INSERT INTO tickets (kind, title, day_id, place_id, time, origin, destination, arrive_time, code, seat, extra, note, note_by,
       id, trip_id, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ...v,
      id,
      tripId,
      by,
      ts,
      ts,
    );
  }
  notifyChange();
  return id;
}

export async function setTicketUsed(db: SQLiteDatabase, id: string, by: PersonId | null) {
  await db.runAsync('UPDATE tickets SET used_by = ?, used_at = ?, updated_at = ? WHERE id = ?', by, by ? now() : null, now(), id);
  notifyChange();
}

export async function deleteTicket(db: SQLiteDatabase, id: string) {
  await db.runAsync('UPDATE tickets SET deleted = 1, updated_at = ? WHERE id = ?', now(), id);
  notifyChange();
}

export async function addTicketFile(db: SQLiteDatabase, ticketId: string, f: { uri: string; name: string; mime: string }) {
  await db.runAsync(
    'INSERT INTO ticket_files (id, ticket_id, uri, name, mime, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    randomUUID(),
    ticketId,
    f.uri,
    f.name,
    f.mime,
    now(),
    now(),
  );
  notifyChange();
}

export async function removeTicketFile(db: SQLiteDatabase, id: string) {
  await db.runAsync('UPDATE ticket_files SET deleted = 1, updated_at = ? WHERE id = ?', now(), id);
  notifyChange();
}
