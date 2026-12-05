import { hhmmToMinutes, localDate, localMinutes } from './time';

describe('time helpers', () => {
  it('uses the company time zone for the work day', () => {
    // 23:30 UTC on 3 Dec is 06:30 on 4 Dec in Jakarta (UTC+7).
    const at = new Date('2026-12-03T23:30:00Z');
    expect(localDate(at, 'Asia/Jakarta')).toBe('2026-12-04');
    expect(localDate(at, 'UTC')).toBe('2026-12-03');
    expect(localMinutes(at, 'Asia/Jakarta')).toBe(6 * 60 + 30);
  });

  it('parses HH:MM', () => {
    expect(hhmmToMinutes('09:00')).toBe(540);
    expect(hhmmToMinutes('18:15')).toBe(1095);
  });
});
