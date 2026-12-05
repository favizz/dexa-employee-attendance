import { originMatcher } from './cors';

describe('originMatcher', () => {
  const allowed = originMatcher('http://localhost:5173, https://dexa-employee-attendance.vercel.app, https://dexa-employee-attendance-*.vercel.app');

  it('allows the listed origins and Vercel preview URLs of this project', () => {
    expect(allowed('http://localhost:5173')).toBe(true);
    expect(allowed('https://dexa-employee-attendance.vercel.app')).toBe(true);
    expect(allowed('https://dexa-employee-attendance-git-feat-vercel-favizz.vercel.app')).toBe(true);
    expect(allowed(undefined)).toBe(true);
  });

  it('rejects other sites, including look-alikes', () => {
    expect(allowed('https://evil.example')).toBe(false);
    expect(allowed('https://dexa-employee-attendance.vercel.app.evil.example')).toBe(false);
    expect(allowed('https://other-project.vercel.app')).toBe(false);
    expect(allowed('https://dexa-employee-attendance-x.evil.app')).toBe(false);
    expect(allowed('https://a.b.dexa-employee-attendance-x.vercel.app')).toBe(false);
    expect(allowed('http://dexa-employee-attendance.vercel.app')).toBe(false);
  });
});
