// Load test for the main API calls. No dependencies: Node 18+ fetch.
//   node scripts/load-test.mjs [api base] [--concurrency 20] [--requests 300]
// Reads only (plus sign-in), so it is safe to point at production with small numbers.
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) ?? 'http://localhost:3000/api').replace(/\/$/, '');
const opt = (name, d) => { const i = args.indexOf(`--${name}`); return i >= 0 ? Number(args[i + 1]) : d; };
const CONCURRENCY = opt('concurrency', 20);
const REQUESTS = opt('requests', 300);

async function login(email) {
  const r = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'Password123!' }) });
  if (!r.ok) throw new Error(`login ${email}: ${r.status}`);
  return (await r.json()).accessToken;
}

const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];

async function run(name, request, total = REQUESTS) {
  const times = []; let errors = 0; let next = 0;
  const started = performance.now();
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, async () => {
    while (next < total) {
      next++;
      const t = performance.now();
      try { const r = await request(); await r.arrayBuffer(); if (!r.ok) errors++; } catch { errors++; }
      times.push(performance.now() - t);
    }
  }));
  const secs = (performance.now() - started) / 1000;
  times.sort((a, b) => a - b);
  const ms = (v) => `${Math.round(v)}`;
  return { endpoint: name, requests: times.length, errors, 'req/s': (times.length / secs).toFixed(1), 'p50 ms': ms(pct(times, 50)), 'p95 ms': ms(pct(times, 95)), 'p99 ms': ms(pct(times, 99)), 'max ms': ms(times.at(-1)) };
}

const hr = await login('hr@dexa.test');
const emp = await login('budi@dexa.test');
const auth = (t) => ({ headers: { authorization: `Bearer ${t}` } });
console.log(`Load test: ${base}  concurrency=${CONCURRENCY}  requests per endpoint=${REQUESTS}\n`);
const results = [];
results.push(await run('GET /health', () => fetch(`${base}/health`)));
results.push(await run('GET /attendance/today (employee)', () => fetch(`${base}/attendance/today`, auth(emp))));
results.push(await run('GET /employees?search=a (HR)', () => fetch(`${base}/employees?search=a&limit=10`, auth(hr))));
results.push(await run('GET /attendance (HR monitoring)', () => fetch(`${base}/attendance?limit=20`, auth(hr))));
results.push(await run('GET /dashboard/summary (HR)', () => fetch(`${base}/dashboard/summary`, auth(hr))));
// bcrypt makes sign-in deliberately slow (cost 10), so it gets fewer requests.
results.push(await run('POST /auth/login (bcrypt)', () => fetch(`${base}/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'budi@dexa.test', password: 'Password123!' }),
}), Math.max(CONCURRENCY, Math.round(REQUESTS / 5))));
console.table(results);
if (results.some((r) => r.errors)) process.exitCode = 1;
