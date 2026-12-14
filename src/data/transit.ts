import * as Location from 'expo-location';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { hasMapsKey, transitRoute, type LatLng, type TransitRoute } from '@/lib/google';
import { readRouteCache, writeRouteCache } from './repo';

/** Straight-line distance in km. */
export function km(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Farther than this from the stop, the phone is not in the trip city yet. */
const NEAR_KM = 40;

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

/** Cache key for a route, shared by Bugün and the map so they reuse each other's answers. */
export function routeKey(from: LatLng, to: LatLng, arriveBy?: string) {
  return `${from.lat.toFixed(4)},${from.lng.toFixed(4)}>${to.lat.toFixed(4)},${to.lng.toFixed(4)}|${arriveBy ?? 'now'}`;
}

/** Farther apart than this, two stops are not a city ride. */
export const CITY_KM = NEAR_KM;

type State = {
  route: TransitRoute | null;
  /** Where the route starts: a previous stop's name, or "Konumun". */
  fromLabel: string | null;
  loading: boolean;
  error: string | null;
  /** True when shown from the cache because the network failed. */
  stale: boolean;
  needsLocation: boolean;
  /** The phone is far from the stop (not in the city yet) and there is no stay to start from. */
  far: boolean;
};

/**
 * Public transport to `to`, from the previous stop when it has a location,
 * else from the phone's location once the user allows it. The last answer is
 * cached, so it still shows offline.
 */
/** A point to start from: a stop or the stay. `placeId` lets Maps match it exactly. */
export type Start = { name: string; at: LatLng; placeId?: string | null };

export function useTransit(
  db: SQLiteDatabase,
  to: LatLng | null,
  prev: Start | null,
  arriveBy?: string,
  stay?: Start | null,
) {
  const [here, setHere] = useState<LatLng | null>(null);
  const [state, setState] = useState<State>({ route: null, fromLabel: null, loading: false, error: null, stale: false, needsLocation: false, far: false });
  // Start from the previous stop; else from here if in the city; else from the stay.
  const hereNear = here && to ? km(here, to) <= NEAR_KM : false;
  // Two stops in different cities (or countries) are not a city ride.
  const gapKm = prev && to ? km(prev.at, to) : 0;
  const gap = gapKm > NEAR_KM ? { from: prev!.name, km: Math.round(gapKm) } : null;
  const start = gap ? null : (prev ?? (here && hereNear ? { name: 'Konumun', at: here } : (stay ?? null)));
  const far = !gap && !prev && !!here && !hereNear && !stay;
  const from = start?.at ?? null;
  const fromLabel = start?.name ?? null;

  const fromKey = from ? `${from.lat.toFixed(4)},${from.lng.toFixed(4)}` : null;
  const toKey = to ? `${to.lat.toFixed(4)},${to.lng.toFixed(4)}` : null;

  // Where the phone is, if the user already allowed it. Never asks by itself.
  const hasPrev = !!prev;
  useEffect(() => {
    let alive = true;
    if (hasPrev || !hasMapsKey()) return;
    Location.getForegroundPermissionsAsync()
      .then(async (p) => {
        if (!p.granted) return;
        // A fresh fix, so the route starts where Maps will start it.
        const pos =
          (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 })) ??
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        if (alive && pos) setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [hasPrev]);

  useEffect(() => {
    let alive = true;
    if (!to || !hasMapsKey()) return;
    // Far away or no start yet: nothing to ask Google (see the return below).
    if (gap || far || !from) return;
    const key = routeKey(from, to, arriveBy);
    (async () => {
      const cached = await readRouteCache<TransitRoute>(db, key);
      if (cached && alive) setState({ route: cached.value, fromLabel, loading: true, error: null, stale: false, needsLocation: false, far: false });
      else if (alive) setState((s) => ({ ...s, loading: true, needsLocation: false, far: false }));
      try {
        const route = await transitRoute(from, to, arriveBy);
        if (!alive) return;
        if (route) await writeRouteCache(db, key, route);
        setState({ route, fromLabel, loading: false, error: route ? null : 'Toplu taşıma bulunamadı.', stale: false, needsLocation: false, far: false });
      } catch {
        if (!alive) return;
        setState({ route: cached?.value ?? null, fromLabel, loading: false, error: cached ? null : 'Süre alınamadı.', stale: !!cached, needsLocation: false, far: false });
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromKey, toKey, arriveBy, fromLabel, far, !!gap]);

  const askLocation = useCallback(async () => {
    const p = await Location.requestForegroundPermissionsAsync();
    if (!p.granted) return;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
  }, []);

  // The start to hand to Google Maps; none means "from where I am", which Maps does itself.
  const origin: Start | null = start && start.name !== 'Konumun' ? start : null;
  if (gap) return { ...state, route: null, loading: false, error: null, far: false, needsLocation: false, gap, origin: null, askLocation };
  if (far) return { ...state, route: null, loading: false, error: null, far: true, needsLocation: false, gap: null, origin, askLocation };
  if (!from) return { ...state, route: null, loading: false, error: null, far: false, needsLocation: true, gap: null, origin, askLocation };
  return { ...state, gap: null, origin, askLocation };
}
