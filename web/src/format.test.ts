import { describe, expect, it } from 'vitest';
import { greetingFor, plural, shiftRange, timeSpan } from './format';

describe('greetingFor', () => {
  it('says morning before noon, afternoon until 18:00, evening after', () => {
    expect(greetingFor(5)).toBe('Good morning');
    expect(greetingFor(11)).toBe('Good morning');
    expect(greetingFor(12)).toBe('Good afternoon');
    expect(greetingFor(15)).toBe('Good afternoon'); // 15:46 WIB said "Good evening" before
    expect(greetingFor(17)).toBe('Good afternoon');
    expect(greetingFor(18)).toBe('Good evening');
    expect(greetingFor(23)).toBe('Good evening');
  });
});

describe('plural', () => {
  it('uses the singular for exactly one', () => {
    expect(plural(1, 'day')).toBe('1 day');
    expect(plural(0, 'day')).toBe('0 days');
    expect(plural(3, 'employee')).toBe('3 employees');
  });
});

describe('shiftRange', () => {
  it('joins the shift times with an en dash', () => {
    expect(shiftRange('09:00', '18:00')).toBe('09:00–18:00');
  });
});

describe('timeSpan', () => {
  it('shows an open day as "since" the clock-in, without an empty duration', () => {
    expect(timeSpan('2026-12-05T12:16:00Z', null, null)).toBe('In 19:16, not clocked out');
  });
  it('shows a finished day with its hours', () => {
    expect(timeSpan('2026-12-05T02:00:00Z', '2026-12-05T11:00:00Z', 540)).toBe('09:00–18:00 · 9h 0m');
  });
});
