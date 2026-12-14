import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { ensureSession, hasSupabase } from '@/lib/supabase';
import type { PersonId } from '@/theme/tokens';
import { useSQLiteContext as useDb } from 'expo-sqlite';

import { getSetting, onLocalChange, useLive } from './repo';
import { joinWithCode, makePair, subscribe, subscribeMembership, syncNow } from './sync';

type SyncCtx = {
  available: boolean;
  /** Paired with the other phone: every trip is shared, new ones too. */
  paired: boolean;
  /** This trip is on the server and both phones see it. */
  shared: boolean;
  /** The pair code to give the other phone. */
  code: string | null;
  lastOk: string | null;
  syncing: boolean;
  error: string | null;
  pair: (me: PersonId) => Promise<string>;
  join: (code: string, me: PersonId) => Promise<string | null>;
  run: () => void;
};

const Ctx = createContext<SyncCtx | null>(null);

function message(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (m.includes('code not found')) return 'Bu kod bulunamadı. Harfleri kontrol et.';
  if (m.toLowerCase().includes('anonymous')) return 'Supabase\'de anonim giriş kapalı.';
  if (m.toLowerCase().includes('network') || m.toLowerCase().includes('fetch')) return 'İnternet yok, sonra tekrar denenecek.';
  return 'Eşitlenemedi. Sonra tekrar denenecek.';
}

/**
 * Keeps shared trips in sync: on open, on return to the app, after edits and
 * on live changes. When paired, new trips from the other phone arrive too.
 */
export function SyncProvider({ tripId, children }: { tripId: string | null; children: React.ReactNode }) {
  const db = useDb();
  const pairCode = useLive(async () => getSetting(db, 'pair'), []);
  const invite = useLive(async () => (tripId ? getSetting(db, `invite:${tripId}`) : null), [tripId]);
  const lastOk = useLive(async () => (tripId ? getSetting(db, `last_ok:${tripId}`) : null), [tripId]);
  const paired = !!pairCode;
  const shared = !!tripId && (!!invite || paired);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const available = hasSupabase();

  const go = useCallback(
    (full: boolean) => {
      if (!available) return;
      setSyncing(true);
      syncNow(db, tripId, full)
        .then(() => setError(null))
        .catch((e) => setError(message(e)))
        .finally(() => setSyncing(false));
    },
    [db, available, tripId],
  );

  const later = useCallback(
    (ms: number, full = false) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => go(full), ms);
    },
    [go],
  );

  // Once per launch (and per open trip): a full run. For a phone that shared a
  // trip the old way this also finds out if the other phone paired them.
  useEffect(() => {
    if (!available) return;
    later(0, true);
    const app = AppState.addEventListener('change', (s) => s === 'active' && go(true));
    return () => {
      app.remove();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [available, tripId, go, later]);

  useEffect(() => {
    if (!available || !tripId || !shared) return;
    const unsubLocal = onLocalChange(() => later(1500));
    const unsubLive = subscribe(tripId, () => later(400));
    return () => {
      unsubLocal();
      unsubLive();
    };
  }, [available, tripId, shared, later]);

  useEffect(() => {
    if (!available || !paired) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    ensureSession()
      .then((uid) => {
        if (!cancelled) stop = subscribeMembership(uid, () => later(400, true));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [available, paired, later]);

  const pair = async (me: PersonId) => {
    setSyncing(true);
    try {
      const c = await makePair(db, me);
      setError(null);
      return c;
    } catch (e) {
      setError(message(e));
      throw e;
    } finally {
      setSyncing(false);
    }
  };

  const join = async (c: string, me: PersonId) => {
    setSyncing(true);
    try {
      const id = await joinWithCode(db, c, me);
      setError(null);
      return id;
    } catch (e) {
      setError(message(e));
      throw e;
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Ctx.Provider
      value={{ available, paired, shared, code: pairCode ?? null, lastOk: lastOk ?? null, syncing, error, pair, join, run: () => go(true) }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSync() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSync outside SyncProvider');
  return v;
}
