import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, Eye, Search } from 'lucide-react';
import { api, qs } from '../api';
import { LIMITS } from '../limits';
import { Column, DataTable } from '../components/DataTable';
import { DateRange, useSlashFocus } from '../components/DateRange';
import { PhotoCell } from '../components/PhotoCell';
import { WorkModeBadge } from '../components/WorkModeBadge';
import { Alert, Avatar, Badge, EmptyState, Input, PageHeader, Select } from '../components/ui';
import { daysAgoYmd, fmtDate, fmtDuration, fmtTime, todayYmd } from '../format';
import type { Attendance, Department, Paged } from '../types';

const LIMIT = 15;

const FILTERS_KEY = 'dexa.monitoring.filters';

// HR view of submitted attendance. Read only by design: there are no edit or delete actions here.
export function AttendanceMonitor() {
  const [departments, setDepartments] = useState<Department[]>([]);
  // Filters can arrive in the URL (the dashboard numbers link here), e.g. ?from=2026-12-05&to=2026-12-05&status=LATE
  // Otherwise the last filters of this session come back (Nielsen #6 recognition rather than recall).
  const [params] = useSearchParams();
  const saved: Record<string, string> = params.size ? {} : (() => { try { return JSON.parse(sessionStorage.getItem(FILTERS_KEY) ?? '{}'); } catch { return {}; } })();
  const pick = (k: string, d = '') => params.get(k) ?? saved[k] ?? d;
  const [from, setFrom] = useState(pick('from', daysAgoYmd(6)));
  const [to, setTo] = useState(pick('to', todayYmd()));
  const [search, setSearch] = useState(pick('search'));
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState(pick('departmentId'));
  const [status, setStatus] = useState(pick('status'));
  const [workMode, setWorkMode] = useState(pick('workMode'));
  const searchRef = useRef<HTMLInputElement>(null);
  useSlashFocus(searchRef);
  useEffect(() => { try { sessionStorage.setItem(FILTERS_KEY, JSON.stringify({ from, to, search, departmentId, status, workMode })); } catch { /* private mode */ } }, [from, to, search, departmentId, status, workMode]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<Attendance> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { api<Department[]>('/departments').then(setDepartments).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(() => { setQ(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => {
    if (!from || !to) return;
    setLoading(true);
    api<Paged<Attendance>>(`/attendance${qs({ from, to, search: q, departmentId, status, workMode, page, limit: LIMIT })}`)
      .then((r) => { setData(r); setError(null); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [from, to, q, departmentId, status, page, workMode]);

  const columns: Column<Attendance>[] = [
    { key: 'name', header: 'Employee', render: (a) => <div className="person"><Avatar name={a.employee?.fullName ?? '?'} size={32} /><div><b>{a.employee?.fullName ?? `#${a.employeeId}`}</b><span className="muted small">{a.employee?.employeeCode} · {a.employee?.departmentName}</span></div></div> },
    { key: 'date', header: 'Date', render: (a) => <span className="nowrap">{fmtDate(a.workDate, { day: '2-digit', month: 'short', year: 'numeric' })}</span> },
    { key: 'in', header: 'Clock in', render: (a) => fmtTime(a.clockInAt) },
    { key: 'out', header: 'Clock out', render: (a) => fmtTime(a.clockOutAt) },
    { key: 'dur', header: 'Work hours', phone: 'hide', render: (a) => fmtDuration(a.workMinutes) },
    { key: 'st', header: 'Status', phone: 'badge', render: (a) => <Badge tone={a.status === 'LATE' ? 'red' : 'green'}>{a.status === 'LATE' ? 'Late' : 'On time'}</Badge> },
    { key: 'loc', header: 'Location', render: (a) => <WorkModeBadge loc={a.clockInLocation} mode={a.workMode} /> },
    { key: 'note', header: 'Note', phone: 'wide', render: (a) => <span className="muted clamp">{a.clockInNote || '-'}</span> },
    { key: 'photo', header: 'Photos', render: (a) => <PhotoCell a={a} /> },
  ];

  return (
    <>
      <PageHeader title="Attendance Monitoring" subtitle="Attendance submitted by employees." actions={<Badge tone="blue"><Eye size={13} /> View only</Badge>} />
      <div className="toolbar card">
        <div className="toolbar-row">
          <div className="search"><Search size={16} /><Input ref={searchRef} placeholder="Search employee name or ID (press /)" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={LIMITS.search.max} aria-label="Search employees" /></div>
          <Select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }} aria-label="Organization">
            <option value="">All organizations</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Attendance status">
            <option value="">All status</option><option value="ON_TIME">On time</option><option value="LATE">Late</option>
          </Select>
          <Select value={workMode} onChange={(e) => { setWorkMode(e.target.value); setPage(1); }} aria-label="Work location">
            <option value="">All locations</option><option value="WFH">WFH (home)</option><option value="WFO">WFO (office)</option><option value="OUTSIDE">Outside</option><option value="UNVERIFIED">Unverified</option>
          </Select>
        </div>
        <DateRange from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); }} />
      </div>
      {error && <Alert>{error}</Alert>}
      <DataTable columns={columns} rows={data?.data ?? []} rowKey={(a) => a.id} loading={loading}
        page={page} limit={LIMIT} total={data?.total} onPage={setPage}
        empty={<EmptyState icon={<ClipboardList size={28} />} title="No attendance in this period" text="Change the dates or filters." />} />
    </>
  );
}
