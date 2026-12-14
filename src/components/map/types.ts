import type { Ref } from 'react';

import type { LatLng } from '@/lib/google';
import type { PersonId } from '@/theme/tokens';

export type MapStop = {
  id: string;
  /** Place in the day's order, as on the cards. */
  n: number;
  name: string;
  at: LatLng;
  next: boolean;
  visitedBy: PersonId | null;
};

export type MapLine = {
  key: string;
  points: LatLng[];
  color: string;
  width: number;
  /** Walking: a dotted ink line. */
  dashed?: boolean;
  /** Rides get an ink outline, like everything else printed on paper. */
  outline?: boolean;
};

export type DayMapHandle = {
  /** Fly to a point, close enough to read the streets. */
  focus: (at: LatLng) => void;
  /** Show every stop of the day. */
  fit: () => void;
};

export type DayMapProps = {
  stops: MapStop[];
  stay: { name: string; at: LatLng } | null;
  lines: MapLine[];
  focusId: string | null;
  onPressStop: (id: string) => void;
  /** Space taken by the floating bars, so pins are never hidden under them. */
  padding: { top: number; bottom: number };
  /** Where to look when the day has no located stop yet. */
  fallback: LatLng;
  showsUser: boolean;
  ref?: Ref<DayMapHandle>;
};
