import { useEffect, useState } from 'react';
import { Loader2, WifiOff } from 'lucide-react';
import { onServerWaking } from '../api';

// The free API server sleeps after 15 idle minutes and takes up to a minute to start.
// Instead of an error, tell people what is happening while requests retry.
export function ServerStatus() {
  const [waking, setWaking] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => onServerWaking(setWaking), []);
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    window.addEventListener('online', up); window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  if (!online) return <div className="server-status" role="status"><WifiOff size={16} aria-hidden /> You are offline. Nothing can be sent until your connection is back.</div>;
  if (!waking) return null;
  return (
    <div className="server-status" role="status">
      <Loader2 size={16} className="spin" aria-hidden /> Waking up the server. This can take up to a minute on the free plan…
    </div>
  );
}
