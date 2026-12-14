/**
 * Google Places (New) and Routes API over plain HTTPS.
 * The key comes from EXPO_PUBLIC_GOOGLE_MAPS_KEY (.env.local, never committed).
 * Restrict the key to these APIs in Google Cloud: it ships inside the app.
 */

const KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY ?? '';

export const hasMapsKey = () => KEY.length > 0;

export type LatLng = { lat: number; lng: number };

/** Rough city centres, to bias place search. */
export const CITY_CENTER: Record<string, LatLng> = {
  Roma: { lat: 41.9028, lng: 12.4964 },
  Floransa: { lat: 43.7696, lng: 11.2558 },
  Venedik: { lat: 45.4408, lng: 12.3155 },
};

export type FoundPlace = { id: string; name: string; address: string; lat: number; lng: number };

export async function searchPlaces(query: string, city: string): Promise<FoundPlace[]> {
  const c = CITY_CENTER[city];
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: 'tr',
      pageSize: 5,
      ...(c ? { locationBias: { circle: { center: { latitude: c.lat, longitude: c.lng }, radius: 15000 } } } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Places ${res.status}`);
  const json = (await res.json()) as {
    places?: { id: string; displayName?: { text: string }; formattedAddress?: string; location: { latitude: number; longitude: number } }[];
  };
  return (json.places ?? []).map((p) => ({
    id: p.id,
    name: p.displayName?.text ?? query,
    address: p.formattedAddress ?? '',
    lat: p.location.latitude,
    lng: p.location.longitude,
  }));
}

export type TransitLeg =
  | { mode: 'walk'; minutes: number }
  | {
      mode: 'transit';
      minutes: number;
      line: string;
      vehicle: string;
      stops: number;
      from: string;
      to: string;
      departs?: string;
      headsign?: string;
      /** Line colour from signage, as #RRGGBB, when Google knows it. */
      color?: string;
      textColor?: string;
      /** Google vehicle type, e.g. SUBWAY, BUS, TRAM, RAIL. */
      kind?: string;
    };

/** A piece of the route line for the map: one walk or one ride, as a Google encoded polyline. */
export type RouteSegment = { mode: 'walk' | 'transit'; path: string; color?: string };

/** `segments` is missing in routes cached before the map screen existed. */
export type TransitRoute = { minutes: number; legs: TransitLeg[]; segments?: RouteSegment[] };

const secs = (d?: string) => (d ? Number(d.replace('s', '')) : 0);
const mins = (s: number) => Math.max(1, Math.round(s / 60));
/** Google sends colours as "#rrggbb" (sometimes without the #). */
const hex = (c?: string) => {
  const m = c?.trim().match(/^#?([0-9a-f]{6})$/i);
  return m ? `#${m[1].toUpperCase()}` : undefined;
};

type ApiStep = {
  travelMode?: string;
  staticDuration?: string;
  polyline?: { encodedPolyline?: string };
  transitDetails?: {
    stopDetails?: { departureStop?: { name?: string }; arrivalStop?: { name?: string }; departureTime?: string };
    localizedValues?: { departureTime?: { time?: { text?: string } } };
    headsign?: string;
    stopCount?: number;
    transitLine?: { name?: string; nameShort?: string; color?: string; textColor?: string; vehicle?: { type?: string; name?: { text?: string } } };
  };
};

/**
 * Public transport between two points. With `arriveBy` (ISO) Google plans to
 * arrive by then; otherwise it leaves now. Consecutive walking steps merge.
 */
export async function transitRoute(from: LatLng, to: LatLng, arriveBy?: string): Promise<TransitRoute | null> {
  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEY,
      'X-Goog-FieldMask': 'routes.duration,routes.legs.steps.travelMode,routes.legs.steps.staticDuration,routes.legs.steps.transitDetails,routes.legs.steps.polyline',
    },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
      destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
      travelMode: 'TRANSIT',
      languageCode: 'tr',
      ...(arriveBy ? { arrivalTime: arriveBy } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Routes ${res.status}`);
  const json = (await res.json()) as { routes?: { duration?: string; legs?: { steps?: ApiStep[] }[] }[] };
  const r = json.routes?.[0];
  if (!r) return null;
  const legs: TransitLeg[] = [];
  const segments: RouteSegment[] = [];
  for (const step of r.legs?.flatMap((l) => l.steps ?? []) ?? []) {
    const s = secs(step.staticDuration);
    const path = step.polyline?.encodedPolyline;
    if (path) {
      const ride = step.travelMode === 'TRANSIT';
      segments.push({ mode: ride ? 'transit' : 'walk', path, color: ride ? hex(step.transitDetails?.transitLine?.color) : undefined });
    }
    if (step.travelMode === 'TRANSIT' && step.transitDetails) {
      const t = step.transitDetails;
      legs.push({
        mode: 'transit',
        minutes: mins(s),
        line: t.transitLine?.nameShort || t.transitLine?.name || '',
        vehicle: t.transitLine?.vehicle?.name?.text ?? '',
        stops: t.stopCount ?? 0,
        from: t.stopDetails?.departureStop?.name ?? '',
        to: t.stopDetails?.arrivalStop?.name ?? '',
        departs: t.localizedValues?.departureTime?.time?.text,
        headsign: t.headsign,
        color: hex(t.transitLine?.color),
        textColor: hex(t.transitLine?.textColor),
        kind: t.transitLine?.vehicle?.type,
      });
    } else {
      const last = legs[legs.length - 1];
      if (last?.mode === 'walk') last.minutes += mins(s);
      else legs.push({ mode: 'walk', minutes: mins(s) });
    }
  }
  return { minutes: mins(secs(r.duration)), legs: legs.filter((l) => l.mode === 'transit' || l.minutes > 0), segments };
}
