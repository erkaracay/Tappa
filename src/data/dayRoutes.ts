import type { SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { hasMapsKey, transitRoute, type LatLng, type TransitRoute } from '@/lib/google';
import { readRouteCache, writeRouteCache } from './repo';
import { CITY_KM, km, routeKey } from './transit';

/** A located point on the day: a stop, or the stay the day starts from. */
export type DayPoint = { id: string; at: LatLng; /** ISO time to arrive by, like on Bugün. */ arriveBy?: string };

export type Hop = {
  from: DayPoint;
  to: DayPoint;
  route: TransitRoute | null;
  loading: boolean;
  /** Shown from the cache because the network failed. */
  stale: boolean;
};

/**
 * Transit between each pair of consecutive points of a day, for the map.
 * Uses the same cache keys as Bugün, so a route seen there draws here offline.
 * Pairs farther apart than a city ride get no route (drawn as a plain line).
 */
export function useDayRoutes(db: SQLiteDatabase, points: DayPoint[]) {
  const pairs = points.slice(1).map((to, i) => ({ from: points[i], to }));
  const sig = pairs.map((p) => `${p.from.id}:${routeKey(p.from.at, p.to.at, p.to.arriveBy)}`).join(';');
  const [hops, setHops] = useState<Record<string, Hop>>({});

  useEffect(() => {
    let alive = true;
    const set = (h: Hop) => alive && setHops((s) => ({ ...s, [`${h.from.id}>${h.to.id}`]: h }));
    for (const { from, to } of pairs) {
      if (km(from.at, to.at) > CITY_KM) continue;
      const key = routeKey(from.at, to.at, to.arriveBy);
      (async () => {
        const cached = await readRouteCache<TransitRoute>(db, key);
        set({ from, to, route: cached?.value ?? null, loading: hasMapsKey(), stale: false });
        if (!hasMapsKey()) return;
        try {
          const route = await transitRoute(from.at, to.at, to.arriveBy);
          if (route) await writeRouteCache(db, key, route);
          set({ from, to, route, loading: false, stale: false });
        } catch {
          set({ from, to, route: cached?.value ?? null, loading: false, stale: !!cached });
        }
      })();
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  return pairs.map(({ from, to }) => hops[`${from.id}>${to.id}`] ?? { from, to, route: null, loading: false, stale: false });
}
