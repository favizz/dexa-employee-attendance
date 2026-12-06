// All times are shown in the company time zone, whatever the viewer's device is set to.
export const TZ = 'Asia/Jakarta';

export const fmtTime = (iso?: string | null, withSeconds = false) =>
  iso ? new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', ...(withSeconds ? { second: '2-digit' } : {}), hourCycle: 'h23' }).format(new Date(iso)) : '--:--';

export const fmtDate = (ymd: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts }).format(new Date(`${ymd}T00:00:00Z`));

export const fmtDuration = (minutes: number | null) => (minutes === null ? '-' : `${Math.floor(minutes / 60)}h ${minutes % 60}m`);

export const todayYmd = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
export const daysAgoYmd = (n: number) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(Date.now() - n * 86400000));

export const EMPLOYMENT_LABEL: Record<string, string> = { PERMANENT: 'Permanent', CONTRACT: 'Contract', PROBATION: 'Probation', INTERN: 'Internship' };

export const WORK_MODE_LABEL: Record<string, string> = { WFH: 'WFH', WFO: 'WFO', OUTSIDE: 'Outside', UNVERIFIED: 'Unverified' };
export const WORK_MODE_TONE: Record<string, 'green' | 'blue' | 'amber' | 'gray'> = { WFH: 'green', WFO: 'blue', OUTSIDE: 'amber', UNVERIFIED: 'gray' };

/** Greeting for an hour of the company day (0-23): morning before noon, afternoon until 18:00, then evening. */
export const greetingFor = (hour: number) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');

/** "1 day", "3 days". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "09:00–18:00", the one way a shift is written everywhere. */
export const shiftRange = (start: string, end: string) => `${start}–${end}`;

/** One attendance day in a line: "09:00–18:00 · 9h 0m", or "In 19:16, not clocked out" while it is open. */
export const timeSpan = (clockInAt: string | null, clockOutAt: string | null, workMinutes: number | null) =>
  !clockOutAt ? `In ${fmtTime(clockInAt)}, not clocked out` : `${shiftRange(fmtTime(clockInAt), fmtTime(clockOutAt))} · ${fmtDuration(workMinutes)}`;
