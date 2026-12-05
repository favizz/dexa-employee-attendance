import { describe, expect, it } from 'vitest';
import { LIMITS } from './limits';
import { EmployeeFormValues, validateEmployee } from './validation';

const today = new Date('2026-12-05T00:00:00Z');
const valid: EmployeeFormValues = {
  fullName: 'Budi Santoso', email: 'budi@dexa.test', phone: '0812-3456-7890', departmentId: '2',
  jobPosition: 'Backend Engineer', joinDate: '2024-01-08', password: 'Welcome123',
  homeLabel: 'Bekasi Barat, Bekasi', homeLatitude: '-6.234', homeLongitude: '106.99', homeRadiusM: '100',
};
const check = (patch: Partial<EmployeeFormValues>, editing = false) => validateEmployee({ ...valid, ...patch }, { editing }, today);
const name = (n: number) => 'A' + 'b'.repeat(n - 1);

describe('validateEmployee (same limits as the API)', () => {
  it('accepts a valid employee', () => expect(check({})).toEqual({}));

  it.each([
    ['fullName', name(LIMITS.fullName.min - 1), true],
    ['fullName', name(LIMITS.fullName.min), false],
    ['fullName', name(LIMITS.fullName.max), false], // 60: civil registry maximum
    ['fullName', name(LIMITS.fullName.max + 1), true],
    ['fullName', 'Sukarno', false],
    ['fullName', 'Budi 2', true],
    ['fullName', "Siti Nur'aini", false],
    ['email', 'budi@', true],
    ['email', `${'a'.repeat(65)}@dexa.test`, true],
    ['email', `${'a'.repeat(64)}@dexa.test`, false],
    ['phone', '', false],
    ['phone', '02112345', true], // 8 digits
    ['phone', '021123456', false], // 9 digits
    ['phone', '0812-3456-7890', false],
    ['phone', '+62 812 3456 7890', false],
    ['phone', '+123456789012345', false], // 15 digits
    ['phone', '+1234567890123456', true], // 16 digits
    ['phone', '812345678', true], // must start with 0 or +
    ['phone', '0812abc', true],
    ['jobPosition', 'Q', true],
    ['jobPosition', 'QA', false],
    ['jobPosition', 'x'.repeat(LIMITS.jobPosition.max + 1), true],
    ['joinDate', '1968-12-31', true],
    ['joinDate', '1969-01-01', false],
    ['joinDate', '2027-03-05', false], // today + 90 days
    ['joinDate', '2027-03-06', true],
    ['password', 'x'.repeat(LIMITS.password.min - 1), true],
    ['password', 'x'.repeat(LIMITS.password.min), false],
    ['password', 'x'.repeat(LIMITS.password.max), false],
    ['password', 'x'.repeat(LIMITS.password.max + 1), true],
    ['password', '🔒'.repeat(18), false], // 72 bytes
    ['password', '🔒'.repeat(18) + 'x', true], // 73 bytes
    ['homeLabel', '', true],
    ['homeLatitude', '', true],
    ['homeLatitude', '-11.5', false],
    ['homeLatitude', '-11.6', true],
    ['homeLatitude', '51.5', true], // London
    ['homeLongitude', '141.5', false],
    ['homeLongitude', '141.6', true],
    ['homeLongitude', 'east', true],
    ['homeRadiusM', '49', true],
    ['homeRadiusM', '50', false],
    ['homeRadiusM', '500', false],
    ['homeRadiusM', '501', true],
  ] as const)('%s = %j -> error: %s', (field, value, hasError) => {
    expect(Boolean(check({ [field]: value })[field])).toBe(hasError);
  });

  it('only requires a password when creating, or when one is typed while editing', () => {
    expect(check({ password: '' }).password).toBeDefined();
    expect(check({ password: '' }, true).password).toBeUndefined();
    expect(check({ password: 'short' }, true).password).toBeDefined();
  });
});
