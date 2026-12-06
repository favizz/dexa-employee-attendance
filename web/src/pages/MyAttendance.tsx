import { useEffect, useState } from 'react';
import { CalendarX } from 'lucide-react';
import { api, qs } from '../api';
import { Column, DataTable } from '../components/DataTable';
import { DateRange } from '../components/DateRange';
import { PhotoCell } from '../components/PhotoCell';
import { WorkModeBadge } from '../components/WorkModeBadge';
import { Alert, Badge, EmptyState, PageHeader } from '../components/ui';
import { daysAgoYmd, fmtDate, fmtDuration, fmtTime, plural, todayYmd } from '../format';
import type { Attendance } from '../types';

export function MyAttendance() {
  const [from, setFrom] = useState(daysAgoYmd(29));
  const [to, setTo] = useState(todayYmd());
  const [rows, setRows] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!from || !to) return;
    setLoading(true);
    api<{ data: Attendance[] }>(`/attendance/me${qs({ from, to })}`)
      .then((r) => { setRows(r.data); setError(null); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [from, to]);

  const onTime = rows.filter((r) => r.status === 'ON_TIME').length;
  const late = rows.filter((r) => r.status === 'LATE').length;
  const wfh = rows.filter((r) => (r.clockInLocation?.mode ?? r.workMode) === 'WFH').length;
  const wfo = rows.filter((r) => (r.clockInLocation?.mode ?? r.workMode) === 'WFO').length;
  const totalMinutes = rows.reduce((s, r) => s + (r.workMinutes ?? 0), 0);

  const columns: Column<Attendance>[] = [
    { key: 'date', header: 'Date', render: (a) => <b>{fmtDate(a.workDate)}</b> },
    { key: 'in', header: 'Clock in', render: (a) => fmtTime(a.clockInAt) },
    { key: 'out', header: 'Clock out', render: (a) => fmtTime(a.clockOutAt) },
    { key: 'dur', header: 'Work hours', render: (a) => fmtDuration(a.workMinutes) },
    { key: 'status', header: 'Status', render: (a) => <Badge tone={a.status === 'LATE' ? 'red' : 'green'}>{a.status === 'LATE' ? 'Late' : 'On time'}</Badge> },
    { key: 'loc', header: 'Location', render: (a) => <WorkModeBadge loc={a.clockInLocation} mode={a.workMode} /> },
    { key: 'note', header: 'Note', render: (a) => <span className="muted clamp">{a.clockInNote || '-'}</span> },
    { key: 'photo', header: 'Photos', render: (a) => <PhotoCell a={a} /> },
  ];

  return (
    <>
      <PageHeader title="My Attendance Log" subtitle={`${plural(rows.length, 'day')} recorded · ${late} late`} />
      <section className="card summary summary-4" aria-label="Period summary">
        <div className="sum"><span>Days recorded</span><b>{loading ? '-' : rows.length}</b><small>{wfh} WFH · {wfo} WFO</small></div>
        <div className="sum"><span>On time</span><b>{loading ? '-' : onTime}</b><small>{rows.length ? `${Math.round((onTime / rows.length) * 100)}% of period` : ' '}</small></div>
        <div className="sum"><span>Late</span><b>{loading ? '-' : late}</b><small>After 09:00 WIB</small></div>
        <div className="sum"><span>Total hours</span><b>{loading ? '-' : fmtDuration(rows.length ? totalMinutes : null)}</b><small>Completed shifts</small></div>
      </section>
      <div className="filters card">
        <DateRange from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />
      </div>
      {error && <Alert>{error}</Alert>}
      <DataTable columns={columns} rows={rows} rowKey={(a) => a.id} loading={loading}
        empty={<EmptyState icon={<CalendarX size={28} />} title="No attendance in this period" text="Clock in from Live Attendance to start your log." />} />
    </>
  );
}
