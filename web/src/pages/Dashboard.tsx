import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api, qs } from '../api';
import { useAuth } from '../auth';
import { Column, DataTable } from '../components/DataTable';
import { LiveClock } from '../components/LiveClock';
import { WorkModeBadge } from '../components/WorkModeBadge';
import { Alert, Avatar, Badge, EmptyState, PageHeader } from '../components/ui';
import { fmtDate, fmtTime, todayYmd } from '../format';
import type { Attendance, Paged, Schedule } from '../types';

interface Summary {
  employees: { total: number; active: number; inactive: number };
  today: { date: string; present: number; onTime: number; late: number; clockedOut: number; notClockedIn: number; byMode?: { wfh: number; wfo: number; outside: number; unverified: number } };
}

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  return h < 11 ? 'Good morning' : h < 15 ? 'Good afternoon' : 'Good evening';
};

/** Today at a glance for the signed-in person, with the way to Live Attendance. */
function TodayWidget() {
  const [today, setToday] = useState<{ schedule: Schedule; record: Attendance | null } | null>(null);
  useEffect(() => { api<{ schedule: Schedule; record: Attendance | null }>('/attendance/today').then(setToday).catch(() => {}); }, []);
  const r = today?.record;
  return (
    <section className="card today-widget" aria-label="Today">
      <LiveClock serverTime={today?.schedule.serverTime} />
      <div>
        <div className="today-row"><span>Schedule</span><b className="num">{today ? `${today.schedule.shiftStart} - ${today.schedule.shiftEnd}` : '--:--'}</b></div>
        <div className="today-row"><span>Clock in</span><b className="num">{r ? fmtTime(r.clockInAt) : '--:--'}</b></div>
        <div className="today-row"><span>Clock out</span><b className="num">{r?.clockOutAt ? fmtTime(r.clockOutAt) : '--:--'}</b></div>
        {r && <div className="today-row"><span>Location</span><WorkModeBadge loc={r.clockInLocation} mode={r.workMode} showDistance={false} /></div>}
      </div>
      <Link to="/live-attendance" className="btn btn-primary btn-block">
        {!r ? 'Clock in' : r.clockOutAt ? 'View today' : 'Clock out'}
      </Link>
    </section>
  );
}

function HrOverview() {
  const [s, setS] = useState<Summary | null>(null);
  const [recent, setRecent] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = todayYmd();
  useEffect(() => {
    Promise.all([api<Summary>('/dashboard/summary'), api<Paged<Attendance>>(`/attendance${qs({ from: today, to: today, limit: 8 })}`)])
      .then(([sum, r]) => { setS(sum); setRecent(r.data); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [today]);
  const link = (params: Record<string, string>) => `/attendance${qs({ from: today, to: today, ...params })}`;
  const n = (v: number | undefined) => (v === undefined ? '-' : v);
  const columns: Column<Attendance>[] = [
    { key: 'name', header: 'Employee', render: (a) => <div className="person"><Avatar name={a.employee?.fullName ?? '?'} size={28} /><div><b>{a.employee?.fullName}</b><span className="muted small">{a.employee?.departmentName}</span></div></div> },
    { key: 'in', header: 'Clock in', render: (a) => fmtTime(a.clockInAt) },
    { key: 'out', header: 'Clock out', render: (a) => fmtTime(a.clockOutAt) },
    { key: 'st', header: 'Status', render: (a) => <Badge tone={a.status === 'LATE' ? 'red' : 'green'}>{a.status === 'LATE' ? 'Late' : 'On time'}</Badge> },
    { key: 'loc', header: 'Location', render: (a) => <WorkModeBadge loc={a.clockInLocation} mode={a.workMode} showDistance={false} /> },
  ];
  return (
    <div>
      {error && <Alert>{error}</Alert>}
      <nav className="card summary" aria-label="Today's numbers">
        <Link to="/employees"><span>Employees</span><b>{n(s?.employees.active)}</b></Link>
        <Link to={link({})}><span>Clocked in</span><b>{n(s?.today.present)}</b><small>{s ? `${s.today.byMode?.wfh ?? 0} WFH · ${s.today.byMode?.wfo ?? 0} WFO` : ' '}</small></Link>
        <Link to={link({ status: 'LATE' })}><span>Late</span><b>{n(s?.today.late)}</b></Link>
        <Link to={link({ workMode: 'OUTSIDE' })}><span>Outside</span><b>{n(s ? (s.today.byMode?.outside ?? 0) + (s.today.byMode?.unverified ?? 0) : undefined)}</b></Link>
        <div className="sum"><span>Not clocked in</span><b>{n(s?.today.notClockedIn)}</b></div>
      </nav>
      <div className="section-head">
        <h2>Today's clock-ins</h2>
        <Link to={link({})} className="link">All attendance <ArrowRight size={14} /></Link>
      </div>
      <DataTable columns={columns} rows={recent} rowKey={(a) => a.id} loading={loading}
        empty={<EmptyState title="Nobody has clocked in yet today" text="Clock-ins appear here as they happen." />} />
    </div>
  );
}

export function Dashboard() {
  const { user, employee } = useAuth();
  return (
    <>
      <PageHeader showOnPhone title={`${greeting()}, ${employee?.fullName.split(' ')[0] ?? ''}`} subtitle={fmtDate(todayYmd(), { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} />
      <div className={user?.role === 'HR_ADMIN' ? 'dash-grid' : ''} style={user?.role === 'HR_ADMIN' ? undefined : { maxWidth: 380 }}>
        <TodayWidget />
        {user?.role === 'HR_ADMIN' && <HrOverview />}
      </div>
    </>
  );
}
