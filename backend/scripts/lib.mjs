// Tiny helpers shared by the check scripts. Plain Node 20+ (fetch, FormData, Blob): runs the same on macOS, Windows and Linux.
export const JPEG_1x1 = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');

export function checker() {
  let pass = 0, fail = 0;
  const check = (name, expected, actual) => {
    if (expected === actual) { pass++; console.log(`  ok   ${name} (${actual})`); }
    else { fail++; console.log(`  FAIL ${name}: expected ${expected}, got ${actual}`); }
  };
  const done = () => { console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0; };
  return { check, done };
}

/** fetch that never throws: { status, body, text, headers }. status 0 means the server was not reachable. */
export async function call(base, path, { method = 'GET', token, json, form, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.authorization = `Bearer ${token}`;
  let body;
  if (json !== undefined) { h['content-type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) { body = new FormData(); for (const [k, v] of Object.entries(form)) { if (v instanceof Blob) body.append(k, v, 'photo.jpg'); else body.append(k, String(v)); } }
  try {
    const res = await fetch(`${base}${path}`, { method, headers: h, body });
    const text = await res.text();
    let parsed = null; try { parsed = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, body: parsed, text, headers: res.headers };
  } catch {
    return { status: 0, body: null, text: '', headers: new Headers() };
  }
}

export const login = (base, email, password) => call(base, '/auth/login', { method: 'POST', json: { email, password } });
export const jpeg = (buf = JPEG_1x1) => new Blob([buf], { type: 'image/jpeg' });
