import { useEffect, useState } from 'react';
import { CalendarX } from 'lucide-react';
import { api, qs } from '../api';
import { Column, DataTable } from '../components/DataTable';
import { PhotoCell } from '../components/PhotoCell';
import { WorkModeBadge } from '../components/WorkModeBadge';
import { Alert, Badge, EmptyState, Field, Input, PageHeader } from '../components/ui';
import { daysAgoYmd, fmtDate, fmtDuration, fmtTime, todayYmd } from '../format';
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

  const late = rows.filter((r) => r.status === 'LATE').length;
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
      <PageHeader title="My Attendance Log" subtitle={`${rows.length} days recorded · ${late} late`} />
      <div className="filters card">
        <Field label="From">{(id) => <Input id={id} type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />}</Field>
        <Field label="To">{(id) => <Input id={id} type="date" value={to} min={from} max={todayYmd()} onChange={(e) => setTo(e.target.value)} />}</Field>
      </div>
      {error && <Alert>{error}</Alert>}
      <DataTable columns={columns} rows={rows} rowKey={(a) => a.id} loading={loading}
        empty={<EmptyState icon={<CalendarX size={28} />} title="No attendance in this period" text="Clock in from Live Attendance to start your log." />} />
    </>
  );
}
