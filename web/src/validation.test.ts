import { describe, expect, it } from 'vitest';
import { LIMITS } from './limits';
import { EmployeeFormValues, validateEmployee } from './validation';

const today = new Date('2026-12-05T00:00:00Z');
const valid: EmployeeFormValues = {
  fullName: 'Budi Santoso', email: 'budi@dexa.test', phone: '0812-3456-7890', departmentId: '2',
  jobPosition: 'Backend Engineer', joinDate: '2024-01-08', password: 'Welcome123',
};
const check = (patch: Partial<EmployeeFormValues>, editing = false) => validateEmployee({ ...valid, ...patch }, { editing }, today);
const name = (n: number) => 'A' + 'b'.repeat(n - 1);

describe('validateEmployee (same limits as the API)', () => {
  it('accepts a valid employee', () => expect(check({})).toEqual({}));

  it.each([
    ['fullName', name(LIMITS.fullName.min - 1), true],
    ['fullName', name(LIMITS.fullName.min), false],
    ['fullName', name(LIMITS.fullName.max), false],
    ['fullName', name(LIMITS.fullName.max + 1), true],
    ['fullName', 'Budi 2', true],
    ['fullName', "Siti Nur'aini", false],
    ['email', 'budi@', true],
    ['email', `${'a'.repeat(65)}@dexa.test`, true],
    ['phone', '', false],
    ['phone', '12345', true],
    ['phone', '123456', false],
    ['phone', '1'.repeat(LIMITS.phone.max), false],
    ['phone', '1'.repeat(LIMITS.phone.max + 1), true],
    ['phone', '0812abc', true],
    ['jobPosition', 'Q', true],
    ['jobPosition', 'QA', false],
    ['jobPosition', 'x'.repeat(LIMITS.jobPosition.max + 1), true],
    ['joinDate', '1989-12-31', true],
    ['joinDate', '1990-01-01', false],
    ['joinDate', '2027-12-05', false],
    ['joinDate', '2027-12-06', true],
    ['password', 'x'.repeat(LIMITS.password.min - 1), true],
    ['password', 'x'.repeat(LIMITS.password.min), false],
    ['password', 'x'.repeat(LIMITS.password.max), false],
    ['password', 'x'.repeat(LIMITS.password.max + 1), true],
  ] as const)('%s = %j -> error: %s', (field, value, hasError) => {
    expect(Boolean(check({ [field]: value })[field])).toBe(hasError);
  });

  it('only requires a password when creating, or when one is typed while editing', () => {
    expect(check({ password: '' }).password).toBeDefined();
    expect(check({ password: '' }, true).password).toBeUndefined();
    expect(check({ password: 'short' }, true).password).toBeDefined();
  });
});
