import { RefObject, useEffect } from 'react';
import { daysAgoYmd, todayYmd } from '../format';
import { Field, Input } from './ui';

const monthStart = () => `${todayYmd().slice(0, 8)}01`;
const PRESETS: { label: string; range: () => [string, string] }[] = [
  { label: 'Today', range: () => [todayYmd(), todayYmd()] },
  { label: 'Yesterday', range: () => [daysAgoYmd(1), daysAgoYmd(1)] },
  { label: 'Last 7 days', range: () => [daysAgoYmd(6), todayYmd()] },
  { label: 'This month', range: () => [monthStart(), todayYmd()] },
  { label: 'Last 30 days', range: () => [daysAgoYmd(29), todayYmd()] },
];

/** Date range with one-tap presets (Nielsen #7 flexibility), and pickers that cannot cross each other (#5). */
export function DateRange({ from, to, onChange }: { from: string; to: string; onChange: (from: string, to: string) => void }) {
  return (
    <div className="date-range">
      <div className="presets" role="group" aria-label="Date range">
        {PRESETS.map((p) => {
          const [f, t] = p.range();
          return <button key={p.label} type="button" className="chip" aria-pressed={f === from && t === to} onClick={() => onChange(f, t)}>{p.label}</button>;
        })}
      </div>
      <div className="date-inputs">
        <Field label="From">{(id) => <Input id={id} type="date" value={from} max={to} onChange={(e) => e.target.value && onChange(e.target.value, to)} />}</Field>
        <Field label="To">{(id) => <Input id={id} type="date" value={to} min={from} max={todayYmd()} onChange={(e) => e.target.value && onChange(from, e.target.value)} />}</Field>
      </div>
    </div>
  );
}

/** Press "/" anywhere on the page to jump to its search box (as in Gmail, GitHub, Slack). */
export function useSlashFocus(ref: RefObject<HTMLInputElement>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); ref.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ref]);
}
