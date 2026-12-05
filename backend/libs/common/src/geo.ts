// Work-location check: is a clock-in at the employee's home (WFH), at an office (WFO), or somewhere else?
export type WorkMode = 'WFH' | 'WFO' | 'OUTSIDE' | 'UNVERIFIED';
export interface GeoPoint { latitude: number; longitude: number }
export interface Fix extends GeoPoint { accuracyM: number }
export interface Place extends GeoPoint { kind: 'HOME' | 'OFFICE'; name: string; radiusM: number }
export interface LocationResult { mode: WorkMode; place: string | null; distanceM: number | null; accuracyM: number }

/** Above this GPS uncertainty the position says too little (Wi-Fi-less laptops, IP-based fixes). */
export const MAX_USEFUL_ACCURACY_M = 200;

const EARTH_RADIUS_M = 6_371_008.8;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres (haversine). Good to well under 1 m at these distances. */
export function distanceM(a: GeoPoint, b: GeoPoint): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Classifies a GPS fix against the employee's home and the offices.
 * A place matches when the fix could be inside its radius: distance minus the reported accuracy <= radius.
 * If several match, the one the fix is most clearly inside (smallest distance/radius) wins.
 */
export function classifyLocation(fix: Fix, places: Place[]): LocationResult {
  const accuracyM = Math.round(fix.accuracyM);
  const measured = places.map((p) => ({ p, d: distanceM(fix, p) })).sort((a, b) => a.d - b.d);
  const nearest = measured[0];
  const base = { place: nearest?.p.name ?? null, distanceM: nearest ? Math.round(nearest.d) : null, accuracyM };
  if (fix.accuracyM > MAX_USEFUL_ACCURACY_M) return { mode: 'UNVERIFIED', ...base };
  const inside = measured.filter(({ p, d }) => Math.max(0, d - fix.accuracyM) <= p.radiusM)
    .sort((a, b) => a.d / a.p.radiusM - b.d / b.p.radiusM);
  if (!inside.length) return { mode: 'OUTSIDE', ...base };
  const best = inside[0];
  return { mode: best.p.kind === 'HOME' ? 'WFH' : 'WFO', place: best.p.name, distanceM: Math.round(best.d), accuracyM };
}

/** Rounds a coordinate to 4 decimals (about 11 m): enough to audit a dispute, not enough to pinpoint a door. */
export const roundCoord = (v: number) => Math.round(v * 1e4) / 1e4;
