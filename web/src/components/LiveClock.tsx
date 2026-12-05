import { useEffect, useState } from 'react';
import { fmtTime, TZ } from '../format';

// Ticks every second from the server's time, so a wrong clock on the employee's device does not mislead them.
export function LiveClock({ serverTime }: { serverTime?: string }) {
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { if (serverTime) setOffset(new Date(serverTime).getTime() - Date.now()); }, [serverTime]);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const at = new Date(now.getTime() + offset);
  return (
    <div className="live-clock">
      <div className="live-time" aria-live="off">{fmtTime(at.toISOString(), true)}<small>WIB</small></div>
      <div className="live-date">{new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(at)}</div>
    </div>
  );
}
