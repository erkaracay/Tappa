import type { Start } from '@/data/transit';

/**
 * Google Maps directions by public transport. Without an origin Maps starts
 * from "Your location". A place id lets Maps match the exact place.
 */
export function mapsDirections(
  to: { name: string; city: string; google_place_id: string | null },
  origin?: Start | null,
) {
  const o = origin
    ? origin.placeId
      ? `&origin=${encodeURIComponent(origin.name)}&origin_place_id=${origin.placeId}`
      : `&origin=${origin.at.lat},${origin.at.lng}`
    : '';
  const dest = `&destination=${encodeURIComponent(`${to.name}, ${to.city}`)}${to.google_place_id ? `&destination_place_id=${to.google_place_id}` : ''}`;
  return `https://www.google.com/maps/dir/?api=1${o}${dest}&travelmode=transit`;
}
