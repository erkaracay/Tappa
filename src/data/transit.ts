import * as Location from 'expo-location';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { hasMapsKey, transitRoute, type LatLng, type TransitRoute } from '@/lib/google';
import { readRouteCache, writeRouteCache } from './repo';

/** Italy's UTC offset on a date: +02:00 in summer time, +01:00 otherwise (EU rule). */
function romeOffset(d: Date) {
  const y = d.getFullYear();
  const lastSunday = (m: number) => {
    const x = new Date(Date.UTC(y, m + 1, 0));
    x.setUTCDate(x.getUTCDate() - x.getUTCDay());
    return x;
  };
  const start = lastSunday(2); // March
  const end = lastSunday(9); // October
  return d >= start && d < end ? '+02:00' : '+01:00';
}

/** "2027-05-14" + "15:00" in Italian local time as ISO, or undefined if in the past. */
export function italyTime(date: Date | null, time: string | null) {
  if (!date || !time) return undefined;
  const ymd = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const iso = `${ymd}T${time}:00${romeOffset(date)}`;
  return new Date(iso).getTime() > Date.now() ? iso : undefined;
}

export function minusMinutes(time: string, m: number) {
  const [h, mm] = time.split(':').map(Number);
  const t = (h * 60 + mm - m + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

type State = {
  route: TransitRoute | null;
  /** Where the route starts: a previous stop's name, or "Konumun". */
  fromLabel: string | null;
  loading: boolean;
  error: string | null;
  /** True when shown from the cache because the network failed. */
  stale: boolean;
  needsLocation: boolean;
};

/**
 * Public transport to `to`, from the previous stop when it has a location,
 * else from the phone's location once the user allows it. The last answer is
 * cached, so it still shows offline.
 */
export function useTransit(
  db: SQLiteDatabase,
  to: LatLng | null,
  prev: { name: string; at: LatLng } | null,
  arriveBy?: string,
) {
  const [here, setHere] = useState<LatLng | null>(null);
  const [state, setState] = useState<State>({ route: null, fromLabel: null, loading: false, error: null, stale: false, needsLocation: false });
  const from = prev?.at ?? here;
  const fromLabel = prev ? prev.name : here ? 'Konumun' : null;

  const fromKey = from ? `${from.lat.toFixed(4)},${from.lng.toFixed(4)}` : null;
  const toKey = to ? `${to.lat.toFixed(4)},${to.lng.toFixed(4)}` : null;

  useEffect(() => {
    let alive = true;
    if (!to || !hasMapsKey()) return;
    if (!from) {
      // Use the location only if already allowed; otherwise wait for a tap.
      Location.getForegroundPermissionsAsync()
        .then(async (p) => {
          if (!alive) return;
          if (p.granted) {
            const pos = await Location.getLastKnownPositionAsync();
            if (alive && pos) setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            else if (alive) setState((s) => ({ ...s, needsLocation: true }));
          } else setState((s) => ({ ...s, needsLocation: true }));
        })
        .catch(() => alive && setState((s) => ({ ...s, needsLocation: true })));
      return () => {
        alive = false;
      };
    }
    const key = `${fromKey}>${toKey}|${arriveBy ?? 'now'}`;
    (async () => {
      const cached = await readRouteCache<TransitRoute>(db, key);
      if (cached && alive) setState({ route: cached.value, fromLabel, loading: true, error: null, stale: false, needsLocation: false });
      else if (alive) setState((s) => ({ ...s, loading: true, needsLocation: false }));
      try {
        const route = await transitRoute(from, to, arriveBy);
        if (!alive) return;
        if (route) await writeRouteCache(db, key, route);
        setState({ route, fromLabel, loading: false, error: route ? null : 'Toplu taşıma bulunamadı.', stale: false, needsLocation: false });
      } catch {
        if (!alive) return;
        setState({ route: cached?.value ?? null, fromLabel, loading: false, error: cached ? null : 'Süre alınamadı.', stale: !!cached, needsLocation: false });
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromKey, toKey, arriveBy, fromLabel]);

  const askLocation = useCallback(async () => {
    const p = await Location.requestForegroundPermissionsAsync();
    if (!p.granted) return;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
  }, []);

  return { ...state, askLocation };
}
