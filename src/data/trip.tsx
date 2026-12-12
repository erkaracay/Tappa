import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useState } from 'react';

import type { PersonId } from '@/theme/tokens';
import { getDays, getSetting, getTrips, setSetting, upgradeSettings, useLive, type Day, type Trip, type TripSummary } from './repo';
import { migrate } from './schema';
import { SyncProvider } from './useSync';

type TripState = {
  trips: TripSummary[];
  /** The open trip, or null when this phone has none yet. */
  trip: Trip | null;
  days: Day[];
  me: PersonId | null;
  setMe: (p: PersonId) => Promise<void>;
  openTrip: (id: string) => Promise<void>;
};

const Ctx = createContext<TripState | null>(null);

function TripLoader({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const trips = useLive(() => getTrips(db), []);
  const current = useLive(() => getSetting(db, 'current_trip'), []);
  const stored = useLive(() => getSetting(db, 'me'), []);
  // Optimistic, so screens see the choice before the write is read back.
  const [picked, setPicked] = useState<PersonId | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const summary = trips ? (trips.find((t) => t.id === (opened ?? current)) ?? trips[0] ?? null) : undefined;
  const loaded = useLive(async () => ({ id: summary?.id ?? null, days: summary ? await getDays(db, summary.id) : [] }), [summary?.id]);

  if (!trips || summary === undefined || current === undefined || stored === undefined || !loaded) return null;
  // Days read for the previous trip linger until the new read lands.
  if (loaded.id !== (summary?.id ?? null)) return null;
  const days = loaded.days;

  const trip: Trip | null = summary ? { id: summary.id, name: summary.name, start_date: summary.start_date } : null;
  const me = picked ?? (stored as PersonId | null);
  const setMe = async (p: PersonId) => {
    setPicked(p);
    await setSetting(db, 'me', p);
  };
  const openTrip = async (id: string) => {
    setOpened(id);
    await setSetting(db, 'current_trip', id);
  };
  return (
    <Ctx.Provider value={{ trips, trip, days, me, setMe, openTrip }}>
      <SyncProvider tripId={trip?.id ?? null}>{children}</SyncProvider>
    </Ctx.Provider>
  );
}

/** Opens the local database, migrates, then provides the open trip. */
export function TripProvider({ children }: { children: React.ReactNode }) {
  return (
    <SQLiteProvider
      databaseName="tappa.db"
      onInit={async (db) => {
        await migrate(db);
        await upgradeSettings(db);
      }}>
      <TripLoader>{children}</TripLoader>
    </SQLiteProvider>
  );
}

/** Trip state that may have no trip open (first launch, trip list). */
export function useTripState() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTripState outside TripProvider');
  return v;
}

/** For screens that only show inside an open trip. */
export function useTrip() {
  const v = useTripState();
  if (!v.trip) throw new Error('useTrip with no trip open');
  return v as TripState & { trip: Trip };
}

export { useSQLiteContext as useDb };
