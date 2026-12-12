import { createContext, useContext, useMemo, useState } from 'react';

import type { PersonId } from '@/theme/tokens';
import { sampleStops, type Stop } from './sample';

/**
 * Tiny in-memory store so the skeleton is interactive. It is replaced by the
 * offline-first expo-sqlite layer in the next PR; screens only use the hook.
 */
type Store = {
  me: PersonId;
  setMe: (p: PersonId) => void;
  stops: Stop[];
  toggleVisited: (id: string) => void;
  stubTorn: boolean;
  setStubTorn: (v: boolean) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<PersonId>('erkin');
  const [stops, setStops] = useState(sampleStops);
  const [stubTorn, setStubTorn] = useState(false);
  const value = useMemo<Store>(
    () => ({
      me,
      setMe,
      stops,
      toggleVisited: (id) =>
        setStops((all) => all.map((s) => (s.id === id ? { ...s, visitedBy: s.visitedBy ? null : me } : s))),
      stubTorn,
      setStubTorn,
    }),
    [me, stops, stubTorn],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}
