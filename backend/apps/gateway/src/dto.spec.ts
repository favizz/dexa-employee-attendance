import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { LIMITS, maxJoinDate } from '@app/common';
import { ClockDto, CreateEmployeeDto, ListEmployeesQuery, LoginDto, UpdateEmployeeDto } from './dto';

// Boundary tests: each limit is checked at min-1, min, max and max+1.
const errorsFor = <T extends object>(cls: new () => T, body: object, field: string) =>
  validateSync(plainToInstance(cls, body) as object, { whitelist: true, forbidNonWhitelisted: true }).filter((e) => e.property === field);
const ok = <T extends object>(cls: new () => T, body: object, field: string) => expect(errorsFor(cls, body, field)).toHaveLength(0);
const bad = <T extends object>(cls: new () => T, body: object, field: string) => expect(errorsFor(cls, body, field).length).toBeGreaterThan(0);

const valid = {
  fullName: 'Budi Santoso', email: 'budi.santoso@dexa.test', phone: '0812-3456-7890', departmentId: 2,
  jobPosition: 'Backend Engineer', employmentStatus: 'PERMANENT', joinDate: '2024-01-08', password: 'Welcome123',
};
const name = (n: number) => 'A' + 'b'.repeat(n - 1);
const with_ = (patch: object) => ({ ...valid, ...patch });

describe('CreateEmployeeDto limits', () => {
  it('accepts a complete valid employee', () => {
    expect(validateSync(plainToInstance(CreateEmployeeDto, valid))).toHaveLength(0);
  });

  it('full name: 2-120 characters, trimmed, letters and . \' - only', () => {
    bad(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.min - 1) }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.min) }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.max) }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: name(LIMITS.fullName.max + 1) }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: '   ' }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: 'Budi123' }), 'fullName');
    bad(CreateEmployeeDto, with_({ fullName: '<script>' }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: "Siti Nur'aini" }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: 'A. Pratama-Putra' }), 'fullName');
    ok(CreateEmployeeDto, with_({ fullName: '  Dewi Lestari  ' }), 'fullName');
  });

  it('email: valid format, at most 150 characters', () => {
    // The part before @ may be at most 64 characters (RFC 5321), so the extra length goes into the domain.
    const email = (n: number) => `${'a'.repeat(60)}@${'b'.repeat(n - 107)}.${'c'.repeat(40)}.test`;
    expect(email(LIMITS.email.max)).toHaveLength(LIMITS.email.max);
    bad(CreateEmployeeDto, with_({ email: `${'a'.repeat(65)}@dexa.test` }), 'email');
    ok(CreateEmployeeDto, with_({ email: email(LIMITS.email.max) }), 'email');
    bad(CreateEmployeeDto, with_({ email: email(LIMITS.email.max + 1) }), 'email');
    bad(CreateEmployeeDto, with_({ email: 'budi@' }), 'email');
    bad(CreateEmployeeDto, with_({ email: 'budi dexa.test' }), 'email');
  });

  it('phone: optional, 6-20 characters, digits with spaces or dashes', () => {
    ok(CreateEmployeeDto, with_({ phone: undefined }), 'phone');
    bad(CreateEmployeeDto, with_({ phone: '12345' }), 'phone');
    ok(CreateEmployeeDto, with_({ phone: '123456' }), 'phone');
    ok(CreateEmployeeDto, with_({ phone: '+62 812-3456-7890123' }), 'phone'); // 20 characters
    bad(CreateEmployeeDto, with_({ phone: '+62 812-3456-78901234' }), 'phone'); // 21 characters
    bad(CreateEmployeeDto, with_({ phone: '------' }), 'phone');
    bad(CreateEmployeeDto, with_({ phone: '0812abc' }), 'phone');
  });

  it('job position: 2-100 characters', () => {
    bad(CreateEmployeeDto, with_({ jobPosition: 'Q' }), 'jobPosition');
    ok(CreateEmployeeDto, with_({ jobPosition: 'QA' }), 'jobPosition');
    ok(CreateEmployeeDto, with_({ jobPosition: 'x'.repeat(LIMITS.jobPosition.max) }), 'jobPosition');
    bad(CreateEmployeeDto, with_({ jobPosition: 'x'.repeat(LIMITS.jobPosition.max + 1) }), 'jobPosition');
  });

  it('password: 8-72 characters', () => {
    bad(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.min - 1) }), 'password');
    ok(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.min) }), 'password');
    ok(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.max) }), 'password');
    bad(CreateEmployeeDto, with_({ password: 'x'.repeat(LIMITS.password.max + 1) }), 'password');
  });

  it('join date: real YYYY-MM-DD between 1990-01-01 and one year from today', () => {
    bad(CreateEmployeeDto, with_({ joinDate: '1989-12-31' }), 'joinDate');
    ok(CreateEmployeeDto, with_({ joinDate: '1990-01-01' }), 'joinDate');
    ok(CreateEmployeeDto, with_({ joinDate: maxJoinDate() }), 'joinDate');
    const tooLate = new Date(`${maxJoinDate()}T00:00:00Z`); tooLate.setUTCDate(tooLate.getUTCDate() + 1);
    bad(CreateEmployeeDto, with_({ joinDate: tooLate.toISOString().slice(0, 10) }), 'joinDate');
    bad(CreateEmployeeDto, with_({ joinDate: '2024-02-30' }), 'joinDate');
    bad(CreateEmployeeDto, with_({ joinDate: '08/01/2024' }), 'joinDate');
  });

  it('rejects unknown departments ids and statuses', () => {
    bad(CreateEmployeeDto, with_({ departmentId: 0 }), 'departmentId');
    bad(CreateEmployeeDto, with_({ employmentStatus: 'FREELANCE' }), 'employmentStatus');
  });
});

describe('UpdateEmployeeDto limits', () => {
  it('allows clearing the phone with an empty string, but not junk', () => {
    ok(UpdateEmployeeDto, { phone: '' }, 'phone');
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
