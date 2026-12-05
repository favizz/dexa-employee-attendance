// End-to-end check against a running stack, including input limits at their boundaries and the location check.
// Creates fresh employees each run, so it can be re-run safely.
//   node scripts/smoke-test.mjs [http://localhost:3000/api]
import { call, checker, jpeg, login } from './lib.mjs';

const A = process.argv[2] ?? 'http://localhost:3000/api';
const { check, done } = checker();
const is = (name, expected, actual) => check(name, expected, actual);
const run = Date.now().toString(36);
const HOME = { homeLabel: 'Bekasi Barat', homeLatitude: -6.234, homeLongitude: 106.99 };
const AT_HOME = { latitude: -6.2341, longitude: 106.9901, accuracy: 15 };
const photo = jpeg();
const fake = new Blob(['not an image'], { type: 'image/jpeg' });

console.log('Auth');
is('health', 200, (await call(A, '/health')).status);
is('wrong password', 401, (await login(A, 'hr@dexa.test', 'wrong')).status);
const hrLogin = await login(A, 'hr@dexa.test', 'Password123!'); is('HR login', 200, hrLogin.status);
const HR = hrLogin.body?.accessToken;
is('no token', 401, (await call(A, '/me')).status);

console.log('Privacy: what the API reveals');
const meResp = await call(A, '/me', { token: HR });
is('no X-Powered-By header', null, meResp.headers.get('x-powered-by'));
is('personal data not cached', 'no-store', meResp.headers.get('cache-control'));
is('nosniff', 'nosniff', meResp.headers.get('x-content-type-options'));
is('health shows no internals', false, /\b(db|database|password|host|stack)\b/i.test((await call(A, '/health')).text));

console.log('HR: employee master data');
const hr = (path, opts = {}) => call(A, path, { token: HR, ...opts });
const EMAIL = `smoke${run}@dexa.test`;
is('list employees', 200, (await hr('/employees?search=a&limit=5')).status);
is('departments', 200, (await hr('/departments')).status);
is('create invalid', 400, (await hr('/employees', { method: 'POST', json: { fullName: 'X', email: 'bad' } })).status);
const NEW = { fullName: 'Smoke Tester', email: EMAIL, departmentId: 2, jobPosition: 'QA Engineer', employmentStatus: 'CONTRACT', joinDate: '2026-12-01', password: 'Welcome123', ...HOME };
const created = await hr('/employees', { method: 'POST', json: NEW }); is('create employee', 201, created.status);
const ID = created.body?.id; console.log(`       code ${created.body?.employeeCode}`);
is('duplicate email', 409, (await hr('/employees', { method: 'POST', json: NEW })).status);
is('update employee', 200, (await hr(`/employees/${ID}`, { method: 'PATCH', json: { jobPosition: 'Senior QA Engineer' } })).status);
is('get employee', 200, (await hr(`/employees/${ID}`)).status);

console.log('Input limits (same rules as the forms)');
let n = 0;
const emp = (fullName, extra = {}, { joinDate = '2026-12-01', password = 'Welcome123' } = {}) => hr('/employees', {
  method: 'POST', json: { fullName, email: `l${++n}${run}@dexa.test`, departmentId: 2, jobPosition: 'QA', employmentStatus: 'INTERN', joinDate, password, ...HOME, ...extra },
});
is('name 61 chars rejected', 400, (await emp('B' + 'c'.repeat(60))).status);
is('name 60 chars accepted', 201, (await emp('B' + 'c'.repeat(59))).status);
is('name with digits rejected', 400, (await emp('Budi 2')).status);
is('password 7 chars rejected', 400, (await emp('Short Pass', {}, { password: 'Welcom1' })).status);
is('join date before 1969 rejected', 400, (await emp('Old Timer', {}, { joinDate: '1968-12-31' })).status);
is('phone with 8 digits rejected', 400, (await emp('Short Phone', { phone: '02112345' })).status);
is('phone with 9 digits accepted', 201, (await emp('Landline Phone', { phone: '021123456' })).status);
is('phone with letters rejected', 400, (await emp('Phone Test', { phone: '0812abc' })).status);
is('home outside Indonesia rejected', 400, (await emp('London Home', { homeLatitude: 51.5, homeLongitude: -0.12 })).status);
is('unknown field rejected', 400, (await emp('Extra Field', { salary: 1 })).status);

console.log('Employee: location check (home is Bekasi Barat, -6.234, 106.99)');
const empLogin = await login(A, EMAIL, 'Welcome123'); is('employee login', 200, empLogin.status);
const EMP = empLogin.body?.accessToken;
const me = (path, opts = {}) => call(A, path, { token: EMP, ...opts });
const where = (json) => me('/attendance/location-check', { method: 'POST', json });
const home = await where(AT_HOME); is('location check at home', 200, home.status);
console.log(`       mode ${home.body?.mode}, ${home.body?.distanceM} m from ${home.body?.place}`);
is('at home is WFH', 'WFH', home.body?.mode);
is('Surabaya is OUTSIDE', 'OUTSIDE', (await where({ latitude: -7.2575, longitude: 112.7521, accuracy: 15 })).body?.mode);
is('imprecise fix is UNVERIFIED', 'UNVERIFIED', (await where({ ...AT_HOME, accuracy: 800 })).body?.mode);
is('location check without coordinates', 400, (await where({})).status);

console.log('Employee: WFH attendance');
const clock = (kind, form) => me(`/attendance/clock-${kind}`, { method: 'POST', form });
is('employee blocked from HR API', 403, (await me('/employees')).status);
is('today (none yet)', 200, (await me('/attendance/today')).status);
is('clock out before in', 400, (await clock('out', { photo, ...AT_HOME })).status);
is('clock in without photo', 400, (await clock('in', { note: 'x', ...AT_HOME })).status);
is('clock in without location', 400, (await clock('in', { photo })).status);
is('clock in with fake image', 400, (await clock('in', { photo: fake, ...AT_HOME })).status);
is('clock in with 256-char note', 400, (await clock('in', { photo, ...AT_HOME, note: 'n'.repeat(256) })).status);
const ins = await clock('in', { photo, ...AT_HOME, note: 'Working from home' }); is('clock in', 201, ins.status);
const AID = ins.body?.id;
is('clock-in tagged WFH', 'WFH', ins.body?.workMode);
is('clock in twice', 409, (await clock('in', { photo, ...AT_HOME })).status);
is('clock out', 201, (await clock('out', { photo, ...AT_HOME })).status);
is('clock out twice', 409, (await clock('out', { photo, ...AT_HOME })).status);
is('own history', 200, (await me('/attendance/me')).status);
is('own photo', 200, (await me(`/attendance/${AID}/photo/in`)).status);

console.log('HR: monitoring (view only)');
const list = await hr('/attendance?search=Smoke%20Tester'); is('attendance list by name', 200, list.status);
console.log(`       rows ${list.body?.total}`);
is('no coordinates in attendance list', false, /atitude|ongitude/.test(list.text));
is('filter by work mode', 200, (await hr('/attendance?workMode=WFH&search=Smoke%20Tester')).status);
is('no home coordinates in directory', false, /atitude|ongitude/.test((await hr(`/employees?search=${EMAIL}`)).text));
is('HR views photo', 200, (await hr(`/attendance/${AID}/photo/out`)).status);
is('dashboard summary', 200, (await hr('/dashboard/summary')).status);
is('HR cannot deactivate self', 400, (await hr('/employees/1', { method: 'PATCH', json: { isActive: false } })).status);
is('deactivate employee', 200, (await hr(`/employees/${ID}`, { method: 'PATCH', json: { isActive: false } })).status);
is('inactive employee cannot log in', 403, (await login(A, EMAIL, 'Welcome123')).status);
done();
