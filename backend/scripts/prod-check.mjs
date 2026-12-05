// Read-only check of a deployed instance: signs in with the demo accounts and reads each area.
// It changes no data, so it is safe to run against production after every deploy.
//   node scripts/prod-check.mjs https://<app>/api
import { call, checker, login } from './lib.mjs';
const A = process.argv[2];
if (!A) { console.error('usage: node scripts/prod-check.mjs <api base url>'); process.exit(2); }
const { check, done } = checker();
const get = (path, token) => call(A, path, { token });

check('health', 200, (await get('/health')).status);
check('web app', 200, (await call(A.replace(/\/api$/, ''), '/')).status);
const hr = await login(A, 'hr@dexa.test', 'Password123!'); check('HR login', 200, hr.status);
check('HR dashboard', 200, (await get('/dashboard/summary', hr.body?.accessToken)).status);
check('employee directory', 200, (await get('/employees', hr.body?.accessToken)).status);
check('attendance monitoring', 200, (await get('/attendance', hr.body?.accessToken)).status);
const emp = await login(A, 'budi@dexa.test', 'Password123!'); check('employee login', 200, emp.status);
check("today's schedule", 200, (await get('/attendance/today', emp.body?.accessToken)).status);
check('own history', 200, (await get('/attendance/me', emp.body?.accessToken)).status);
check('employee blocked from HR API', 403, (await get('/employees', emp.body?.accessToken)).status);
done();
