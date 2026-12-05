// Waits until the API answers and the demo HR account can sign in (services up, migrations done).
//   node scripts/wait-for-api.mjs [http://localhost:3000/api] [seconds]
import { login } from './lib.mjs';
const base = process.argv[2] ?? 'http://localhost:3000/api';
const limit = Number(process.argv[3] ?? 180);
let last = 0;
for (let i = 1; i <= limit; i++) {
  last = (await login(base, 'hr@dexa.test', 'Password123!')).status;
  if (last === 200) { console.log(`API ready after ${i}s`); process.exit(0); }
  await new Promise((r) => setTimeout(r, 1000));
}
console.log(`API not ready after ${limit}s (last status ${last})`);
process.exit(1);
