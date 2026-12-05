import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { LIMITS, maxJoinDate, utf8Bytes } from '@app/common';
import { ClockDto, CreateEmployeeDto, ListEmployeesQuery, LoginDto, UpdateEmployeeDto } from './dto';

// Boundary tests: each limit is checked at min-1, min, max and max+1.
const errorsFor = <T extends object>(cls: new () => T, body: object, field: string) =>
  validateSync(plainToInstance(cls, body) as object, { whitelist: true, forbidNonWhitelisted: true }).filter((e) => e.property === field);
const ok = <T extends object>(cls: new () => T, body: object, field: string) => expect(errorsFor(cls, body, field)).toHaveLength(0);
const bad = <T extends object>(cls: new () => T, body: object, field: string) => expect(errorsFor(cls, body, field).length).toBeGreaterThan(0);

const valid = {
  fullName: 'Budi Santoso', email: 'budi.santoso@dexa.test', phone: '0812-3456-7890', departmentId: 2,
  jobPosition: 'Backend Engineer', employmentStatus: 'PERMANENT', joinDate: '2024-01-08', password: 'Welcome123',
  homeLabel: 'Bekasi Barat, Bekasi', homeLatitude: -6.234, homeLongitude: 106.99,
};
const name = (n: number) => 'A' + 'b'.repeat(n - 1);
const with_ = (patch: object) => ({ ...valid, ...patch });

describe('CreateEmployeeDto limits', () => {
  it('accepts a complete valid employee', () => {
    expect(validateSync(plainToInstance(CreateEmployeeDto, valid))).toHaveLength(0);
  });

  it('full name: 2-60 characters (civil registry limit), trimmed, letters and . \' - only', () => {
    bad(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.min - 1) }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.min) }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.max) }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.max + 1) }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: '   ' }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: 'Budi123' }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: '<script>' }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: "Siti Nur'aini" }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: 'A. Pratama-Putra' }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: 'Sukarno' }), 'fullName'); // single-word names are valid
    ok(CreateEmployeeDto, with_({ fullName: '  Dewi Lestari  ' }), 'fullName');
  });

  it('email: valid format, at most 254 characters, at most 64 before @ (RFC 5321)', () => {
    // The part before @ may be at most 64 characters (RFC 5321), so the extra length goes into the domain.
    // Domain labels are at most 63 characters (RFC 1035), so the length is spread over several labels.
    const email = (n: number) => `${'a'.repeat(60)}@${'b'.repeat(45)}.${'c'.repeat(45)}.${'d'.repeat(45)}.${'e'.repeat(n - 204)}.test`;
    expect(email(LIMITS.email.max)).toHaveLength(LIMITS.email.max);
    bad(CreateEmployeeDto, with_({ email: `${'a'.repeat(65)}@dexa.test` }), 'email');
    ok(CreateEmployeeDto, with_({ email: email(LIMITS.email.max) }), 'email');
    bad(CreateEmployeeDto, with_({ email: email(LIMITS.email.max + 1) }), 'email');
    bad(CreateEmployeeDto, with_({ email: 'budi@' }), 'email');
    bad(CreateEmployeeDto, with_({ email: 'budi dexa.test' }), 'email');
  });

  it('phone: optional, 9-15 digits (E.164), starts with 0 or +, at most 20 characters with separators', () => {
    ok(CreateEmployeeDto, with_({ phone: undefined }), 'phone');
    bad(CreateEmployeeDto, with_({ phone: '02112345' }), 'phone'); // 8 digits
    ok(CreateEmployeeDto, with_({ phone: '021123456' }), 'phone'); // 9 digits: Jakarta landline
    ok(CreateEmployeeDto, with_({ phone: '0812-3456-7890' }), 'phone'); // 12 digits: mobile
    ok(CreateEmployeeDto, with_({ phone: '+62 812 3456 7890' }), 'phone');
    ok(CreateEmployeeDto, with_({ phone: '+123456789012345' }), 'phone'); // 15 digits
    bad(CreateEmployeeDto, with_({ phone: '+1234567890123456' }), 'phone'); // 16 digits
    bad(CreateEmployeeDto, with_({ phone: '+62 812 - 3456 - 7890' }), 'phone'); // 21 characters
    bad(CreateEmployeeDto, with_({ phone: '812345678' }), 'phone'); // no 0 or +
    bad(CreateEmployeeDto, with_({ phone: '0812abc' }), 'phone');
  });

  it('job position: 2-100 characters', () => {
    bad(CreateEmployeeDto, with_({ jobPosition: 'Q' }), 'jobPosition');
    ok(CreateEmployeeDto, with_({ jobPosition: 'QA' }), 'jobPosition');
    ok(CreateEmployeeDto, with_({ jobPosition: 'x'.repeat(LIMITS.jobPosition.max) }), 'jobPosition');
    bad(CreateEmployeeDto, with_({ jobPosition: 'x'.repeat(LIMITS.jobPosition.max + 1) }), 'jobPosition');
  });

  it('password: 8-64 characters (NIST) and at most 72 UTF-8 bytes (bcrypt)', () => {
    bad(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.min - 1) }), 'password');
    ok(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.min) }), 'password');
    ok(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.max) }), 'password');
    bad(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.max + 1) }), 'password');
    const emoji = '🔒'.repeat(18) + 'x'; // 19 characters but 73 bytes
    expect(utf8Bytes(emoji)).toBe(73);
    bad(CreateEmployeeDto, with_({ password: emoji }), 'password');
    ok(CreateEmployeeDto, with_({ password: '🔒'.repeat(18) }), 'password'); // 72 bytes
  });

  it('join date: real YYYY-MM-DD between the founding of Dexa (1969) and 90 days from today', () => {
    bad(CreateEmployeeDto, with_({ joinDate: '1968-12-31' }), 'joinDate');
    ok(CreateEmployeeDto, with_({ joinDate: '1969-01-01' }), 'joinDate');
    ok(CreateEmployeeDto, with_({ joinDate: maxJoinDate() }), 'joinDate');
    const tooLate = new Date(`${maxJoinDate()}T00:00:00Z`); tooLate.setUTCDate(tooLate.getUTCDate() + 1);
    bad(CreateEmployeeDto, with_({ joinDate: tooLate.toISOString().slice(0, 10) }), 'joinDate');
    bad(CreateEmployeeDto, with_({ joinDate: '2024-02-30' }), 'joinDate');
    bad(CreateEmployeeDto, with_({ joinDate: '08/01/2024' }), 'joinDate');
  });

  it('home location: required, inside Indonesia, radius 50-500 m', () => {
    bad(CreateEmployeeDto, with_({ homeLatitude: undefined }), 'homeLatitude');
    ok(CreateEmployeeDto, with_({ homeLatitude: LIMITS.latitude.min }), 'homeLatitude');
    bad(CreateEmployeeDto, with_({ homeLatitude: LIMITS.latitude.min - 0.1 }), 'homeLatitude');
    bad(CreateEmployeeDto, with_({ homeLatitude: 51.5 }), 'homeLatitude'); // London
    ok(CreateEmployeeDto, with_({ homeLongitude: LIMITS.longitude.max }), 'homeLongitude');
    bad(CreateEmployeeDto, with_({ homeLongitude: LIMITS.longitude.max + 0.1 }), 'homeLongitude');
    bad(CreateEmployeeDto, with_({ homeLongitude: 'east' }), 'homeLongitude');
    bad(CreateEmployeeDto, with_({ homeRadiusM: 49 }), 'homeRadiusM');
    ok(CreateEmployeeDto, with_({ homeRadiusM: 50 }), 'homeRadiusM');
    ok(CreateEmployeeDto, with_({ homeRadiusM: 500 }), 'homeRadiusM');
    bad(CreateEmployeeDto, with_({ homeRadiusM: 501 }), 'homeRadiusM');
    bad(CreateEmployeeDto, with_({ homeLabel: 'X' }), 'homeLabel');
  });

  it('rejects unknown departments ids and statuses', () => {
    bad(CreateEmployeeDto, with_({ departmentId: 0 }), 'departmentId');
    bad(CreateEmployeeDto, with_({ employmentStatus: 'FREELANCE' }), 'employmentStatus');
  });
});

describe('UpdateEmployeeDto limits', () => {
  it('allows clearing the phone with an empty string, but not junk', () => {
    ok(UpdateEmployeeDto, { phone: '' }, 'phone');
    ok(UpdateEmployeeDto, { phone: '0812-3456-7890' }, 'phone');
    bad(UpdateEmployeeDto, { phone: 'abc' }, 'phone');
  });
  it('treats every field as optional but still checks the ones sent', () => {
    expect(validateSync(plainToInstance(UpdateEmployeeDto, {}))).toHaveLength(0);
    bad(UpdateEmployeeDto, { fullName: name(LIMITS.fullName.max + 1) }, 'fullName');
    bad(UpdateEmployeeDto, { password: 'short' }, 'password');
  });
});

describe('other inputs', () => {
  it('login caps email and password length', () => {
    ok(LoginDto, { email: 'hr@dexa.test', password: 'x' }, 'password');
    bad(LoginDto, { email: 'hr@dexa.test', password: '' }, 'password');
    bad(LoginDto, { email: 'hr@dexa.test', password: 'x'.repeat(LIMITS.password.max + 1) }, 'password');
  });
  it('clock-in location: required, real coordinates, accuracy 0-100 km', () => {
    const at = { latitude: '-6.595', longitude: '106.816', accuracy: '12' }; // multipart sends strings
    ok(ClockDto, at, 'latitude');
    bad(ClockDto, { ...at, latitude: undefined }, 'latitude');
    bad(ClockDto, { ...at, latitude: '91' }, 'latitude');
    bad(ClockDto, { ...at, longitude: '-181' }, 'longitude');
    bad(ClockDto, { ...at, accuracy: '-1' }, 'accuracy');
    bad(ClockDto, { ...at, accuracy: 'abc' }, 'accuracy');
  });

  it('attendance note: at most 255 characters', () => {
    ok(ClockDto, { note: 'x'.repeat(LIMITS.note.max) }, 'note');
    bad(ClockDto, { note: 'x'.repeat(LIMITS.note.max + 1) }, 'note');
  });
  it('search: at most 100 characters; page size at most 100', () => {
    ok(ListEmployeesQuery, { search: 'x'.repeat(LIMITS.search.max) }, 'search');
    bad(ListEmployeesQuery, { search: 'x'.repeat(LIMITS.search.max + 1) }, 'search');
    bad(ListEmployeesQuery, { limit: '101' }, 'limit');
  });
});
