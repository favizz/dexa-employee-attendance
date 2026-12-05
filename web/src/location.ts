// Device position for the WFH/WFO check, via the browser's Geolocation API.
export interface Fix { latitude: number; longitude: number; accuracy: number; at: number }
export type LocationProblem = 'unsupported' | 'insecure' | 'denied' | 'unavailable' | 'timeout';
export class LocationError extends Error {
  constructor(public problem: LocationProblem) { super(problem); }
}

/** One precise position. Rejects with a LocationError that says why, so the UI can explain how to fix it. */
export function getFix(timeoutMs = 15_000): Promise<Fix> {
  if (!window.isSecureContext) return Promise.reject(new LocationError('insecure'));
  if (!('geolocation' in navigator)) return Promise.reject(new LocationError('unsupported'));
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, at: Date.now() }),
      (e) => reject(new LocationError(e.code === e.PERMISSION_DENIED ? 'denied' : e.code === e.TIMEOUT ? 'timeout' : 'unavailable')),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30_000 },
    );
  });
}

/** Adds the position to a clock-in or clock-out form. */
export function appendFix(form: FormData, fix: Fix) {
  form.append('latitude', String(fix.latitude));
  form.append('longitude', String(fix.longitude));
  form.append('accuracy', String(Math.round(fix.accuracy)));
}

export const fmtDistance = (m: number | null | undefined) =>
  m == null ? '' : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`;
