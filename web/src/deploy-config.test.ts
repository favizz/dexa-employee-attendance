import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The Vercel headers decide whether the browser lets the app use the camera and location at all.
// A wrong Permissions-Policy blocked location in production once (#51); this keeps it from coming back.
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const policy: string = vercel.headers.flatMap((h: any) => h.headers).find((h: any) => h.key === 'Permissions-Policy').value;

describe('vercel.json Permissions-Policy', () => {
  it('allows camera and geolocation for this site only', () => {
    expect(policy).toMatch(/(^|,\s*)camera=\(self\)/);
    expect(policy).toMatch(/(^|,\s*)geolocation=\(self\)/);
  });
  it('keeps the microphone off', () => {
    expect(policy).toMatch(/microphone=\(\)/);
  });
});
