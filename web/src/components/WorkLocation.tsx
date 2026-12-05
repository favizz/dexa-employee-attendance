import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Home, MapPin, MapPinOff, RefreshCw } from 'lucide-react';
import { api } from '../api';
import { Fix, fmtDistance, getFix, LocationError, LocationProblem } from '../location';
import type { LocationResult } from '../types';
import { PermissionHelp } from './PermissionHelp';
import { Button } from './ui';

export type LocationState =
  | { status: 'locating' }
  | { status: 'ready'; fix: Fix; result: LocationResult }
  | { status: 'error'; problem: LocationProblem | 'server'; message?: string };

/** Finds the device position and asks the server what it means (home, office or outside). */
export function useWorkLocation() {
  const [state, setState] = useState<LocationState>({ status: 'locating' });
  const busy = useRef(false);
  const check = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState({ status: 'locating' });
    try {
      const fix = await getFix();
      const result = await api<LocationResult>('/attendance/location-check', {
        method: 'POST', body: JSON.stringify({ latitude: fix.latitude, longitude: fix.longitude, accuracy: Math.round(fix.accuracy) }), retry: true,
      });
      setState({ status: 'ready', fix, result });
    } catch (e) {
      setState(e instanceof LocationError ? { status: 'error', problem: e.problem } : { status: 'error', problem: 'server', message: (e as Error).message });
    } finally { busy.current = false; }
  }, []);
  useEffect(() => { check(); }, [check]);
  /** A position no older than a minute, re-measured if needed, for the clock-in itself. */
  const freshFix = useCallback(async () => {
    if (state.status === 'ready' && Date.now() - state.fix.at < 60_000) return state.fix;
    await check();
    return null;
  }, [state, check]);
  return { state, check, freshFix };
}

const PROBLEM_TEXT: Record<LocationProblem | 'server', { title: string; text: string; help?: boolean }> = {
  denied: { title: 'Location access is blocked', text: 'Dexa HR needs your location to record whether you work from home or the office.', help: true },
  insecure: { title: 'Location needs a secure connection', text: 'Open the app over https:// to share your location.' },
  unsupported: { title: 'This browser cannot share its location', text: 'Use a recent Chrome, Edge, Firefox or Safari.' },
  unavailable: { title: 'Your device could not find its position', text: 'Turn on location services (and Wi-Fi on laptops), then check again.', help: true },
  timeout: { title: 'Finding your position took too long', text: 'Move closer to a window or turn on Wi-Fi, then check again.' },
  server: { title: 'Could not check your location', text: '' },
};

/** The status line on Live Attendance: where you are, as the server sees it, and how to fix problems. */
export function WorkLocationPanel({ state, onRetry }: { state: LocationState; onRetry: () => void }) {
  if (state.status === 'locating') {
    return <div className="loc loc-pending" role="status"><MapPin size={18} /><div><b>Finding your location…</b><span>Allow location access if your browser asks.</span></div></div>;
  }
  if (state.status === 'error') {
    const p = PROBLEM_TEXT[state.problem];
    return (
      <div className="loc loc-bad" role="alert">
        <MapPinOff size={18} />
        <div>
          <b>{p.title}</b>
          <span>{state.message ?? p.text}</span>
          {p.help && <PermissionHelp kind="location" />}
          <Link to="/help#location-problems" className="small">More help with location</Link>
          <Button variant="secondary" className="btn-sm" onClick={onRetry}><RefreshCw size={14} /> Check again</Button>
        </div>
      </div>
    );
  }
  const { result } = state;
  const acc = `±${fmtDistance(result.accuracyM)}`;
  const view = {
    WFH: { tone: 'good', icon: <Home size={18} />, title: 'At home: Work From Home', text: `${fmtDistance(result.distanceM)} from your home location (${acc})` },
    WFO: { tone: 'good', icon: <Building2 size={18} />, title: `At the office: ${result.place}`, text: `Work From Office (${acc})` },
    OUTSIDE: { tone: 'warn', icon: <MapPin size={18} />, title: 'Outside your home and office', text: `${fmtDistance(result.distanceM)} from ${result.place === 'Home' ? 'your home' : result.place}. You can still clock in; HR will see it as Outside.` },
    UNVERIFIED: { tone: 'warn', icon: <MapPin size={18} />, title: 'Your position is too rough to check', text: `Accuracy is ${acc}. Turn on precise location or Wi-Fi, then check again.` },
  }[result.mode];
  return (
    <div className={`loc loc-${view.tone}`} role="status">
      {view.icon}
      <div><b>{view.title}</b><span>{view.text}</span>{view.tone === 'warn' && <Link to="/help#location" className="small">What does this mean?</Link>}</div>
      <button type="button" className="icon-btn" onClick={onRetry} aria-label="Check location again" title="Check location again"><RefreshCw size={16} /></button>
    </div>
  );
}
