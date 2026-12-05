// Dates are stored in UTC; the work day and lateness are judged in the company time zone.
const parts = (date: Date, timeZone: string) => {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p: Record<string, string> = {};
  for (const { type, value } of f.formatToParts(date)) p[type] = value;
  return p;
};

/** YYYY-MM-DD of `date` in `timeZone`. */
export const localDate = (date: Date, timeZone: string): string => {
  const p = parts(date, timeZone);
  return `${p.year}-${p.month}-${p.day}`;
};

/** Minutes since local midnight of `date` in `timeZone`. */
export const localMinutes = (date: Date, timeZone: string): number => {
  const p = parts(date, timeZone);
  return Number(p.hour) * 60 + Number(p.minute);
};

/** "09:00" -> 540 */
export const hhmmToMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
