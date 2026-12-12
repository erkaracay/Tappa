import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { hasSupabase } from '@/lib/supabase';
import type { PersonId } from '@/theme/tokens';
import { useSQLiteContext as useDb } from 'expo-sqlite';

import { getSetting, onLocalChange, useLive } from './repo';
import { joinTrip, shareTrip, subscribe, syncNow } from './sync';

type SyncCtx = {
  available: boolean;
  shared: boolean;
  code: string | null;
  lastOk: string | null;
  syncing: boolean;
  error: string | null;
  share: (me: PersonId) => Promise<string>;
  join: (code: string, me: PersonId) => Promise<string>;
  run: () => void;
};

const Ctx = createContext<SyncCtx | null>(null);

function message(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (m.includes('code not found')) return 'Bu kodla bir gezi bulunamadı.';
  if (m.toLowerCase().includes('anonymous')) return 'Supabase\'de anonim giriş kapalı.';
  if (m.toLowerCase().includes('network') || m.toLowerCase().includes('fetch')) return 'İnternet yok, sonra tekrar denenecek.';
  return 'Eşitlenemedi. Sonra tekrar denenecek.';
}

/** Keeps the shared trip in sync: on open, on return to the app, after edits and on live changes. */
export function SyncProvider({ tripId, children }: { tripId: string | null; children: React.ReactNode }) {
  const db = useDb();
  const code = useLive(async () => (tripId ? getSetting(db, `invite:${tripId}`) : null), [tripId]);
  const lastOk = useLive(async () => (tripId ? getSetting(db, `last_ok:${tripId}`) : null), [tripId]);
  const shared = !!tripId && !!code;
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const available = hasSupabase();

  const run = useCallback(() => {
    if (!available || !tripId) return;
    setSyncing(true);
    syncNow(db, tripId)
      .then(() => setError(null))
      .catch((e) => setError(message(e)))
      .finally(() => setSyncing(false));
  }, [db, available, tripId]);

  const later = useCallback(
    (ms: number) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(run, ms);
    },
    [run],
  );

  useEffect(() => {
    if (!available || !tripId || !shared) return;
    later(0);
    const unsubLocal = onLocalChange(() => later(1500));
    const unsubLive = subscribe(tripId, () => later(400));
    const app = AppState.addEventListener('change', (s) => s === 'active' && run());
    return () => {
      unsubLocal();
      unsubLive();
      app.remove();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [available, tripId, shared, run, later]);

  const share = async (me: PersonId) => {
    setSyncing(true);
    try {
      if (!tripId) throw new Error('no trip');
      const c = await shareTrip(db, tripId, me);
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
      const id = await joinTrip(db, c, me);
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
    <Ctx.Provider value={{ available, shared, code: code ?? null, lastOk: lastOk ?? null, syncing, error, share, join, run }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSync() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSync outside SyncProvider');
  return v;
}
