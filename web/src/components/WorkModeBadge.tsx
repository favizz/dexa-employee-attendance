import { WORK_MODE_LABEL, WORK_MODE_TONE } from '../format';
import { fmtDistance } from '../location';
import type { LocationResult, WorkMode } from '../types';
import { Badge } from './ui';

/** "WFH · 16 m" — the work mode of a clock-in or clock-out and how far it was from the matched place. */
export function WorkModeBadge({ mode, loc, showDistance = true }: { mode?: WorkMode | null; loc?: LocationResult | null; showDistance?: boolean }) {
  const m = loc?.mode ?? mode;
  if (!m) return <span className="muted" title="Recorded before location checks were added">-</span>;
  const where = loc && loc.distanceM != null ? `${fmtDistance(loc.distanceM)} from ${loc.place === 'Home' ? 'home' : loc.place}` : '';
  return (
    <span className="mode" title={loc ? `${where} (accuracy ±${fmtDistance(loc.accuracyM)})` : undefined}>
      <Badge tone={WORK_MODE_TONE[m]}>{WORK_MODE_LABEL[m]}</Badge>
      {showDistance && where && <span className="muted small">{where}</span>}
    </span>
  );
}
