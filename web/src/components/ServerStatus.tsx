import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { onServerWaking } from '../api';

// The free API server sleeps after 15 idle minutes and takes up to a minute to start.
// Instead of an error, tell people what is happening while requests retry.
export function ServerStatus() {
  const [waking, setWaking] = useState(false);
  useEffect(() => onServerWaking(setWaking), []);
  if (!waking) return null;
  return (
    <div className="server-status" role="status">
      <Loader2 size={16} className="spin" aria-hidden /> Waking up the server. This can take up to a minute on the free plan…
    </div>
  );
}
