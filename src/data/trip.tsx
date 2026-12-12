import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useState } from 'react';

import type { PersonId } from '@/theme/tokens';
import { ensureTrip, getDays, getSetting, getTrip, setSetting, useLive, type Day, type Trip } from './repo';
import { migrate } from './schema';
import { SyncProvider } from './useSync';

type TripCtx = {
  trip: Trip;
  days: Day[];
  me: PersonId | null;
  setMe: (p: PersonId) => Promise<void>;
};

const Ctx = createContext<TripCtx | null>(null);

function TripLoader({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const trip = useLive(() => getTrip(db), []);
  const days = useLive(async () => (trip ? getDays(db, trip.id) : []), [trip?.id]);
  const stored = useLive(() => getSetting(db, 'me'), []);
  // Optimistic, so screens see the choice before the write is read back.
  const [picked, setPicked] = useState<PersonId | null>(null);
  if (!trip || !days || stored === undefined) return null;
  const me = picked ?? (stored as PersonId | null);
  const setMe = async (p: PersonId) => {
    setPicked(p);
    await setSetting(db, 'me', p);
  };
  return (
    <Ctx.Provider value={{ trip, days, me, setMe }}>
      {children}
    </Ctx.Provider>
  );
}

/** Opens the local database, migrates, seeds the trip, then provides it. */
export function TripProvider({ children }: { children: React.ReactNode }) {
  return (
    <SQLiteProvider
      databaseName="tappa.db"
      onInit={async (db) => {
        await migrate(db);
        await ensureTrip(db);
      }}>
      <TripLoader>
        <SyncProvider>{children}</SyncProvider>
      </TripLoader>
    </SQLiteProvider>
  );
}

export function useTrip() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTrip outside TripProvider');
  return v;
}

export { useSQLiteContext as useDb };
