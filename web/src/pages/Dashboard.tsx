import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CircleHelp, ClipboardList, Fingerprint, Users } from 'lucide-react';
import { api, qs } from '../api';
import { useAuth } from '../auth';
import { Column, DataTable } from '../components/DataTable';
import { LiveClock } from '../components/LiveClock';
import { WorkModeBadge } from '../components/WorkModeBadge';
import { Alert, Avatar, Badge, EmptyState, PageHeader } from '../components/ui';
import { daysAgoYmd, fmtDate, fmtDuration, fmtTime, todayYmd } from '../format';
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
function TodayWidget({ isHr }: { isHr: boolean }) {
  const [today, setToday] = useState<{ schedule: Schedule; record: Attendance | null } | null>(null);
  useEffect(() => { api<{ schedule: Schedule; record: Attendance | null }>('/attendance/today').then(setToday).catch(() => {}); }, []);
  const r = today?.record;
  const statusBadge = !r ? <Badge tone="gray">Not clocked in</Badge>
    : r.clockOutAt ? <Badge tone="blue">Completed</Badge>
    : <Badge tone="green">On shift</Badge>;

  return (
    <div className="dash-rail">
      <section className="card today-widget" aria-label="Today">
        <div className="today-head">
          <span className="card-title">Today's attendance</span>
          {statusBadge}
        </div>
        <LiveClock serverTime={today?.schedule.serverTime} />
        <div className="today-rows">
          <div className="today-row"><span>Schedule</span><b className="num">{today ? `${today.schedule.shiftStart} - ${today.schedule.shiftEnd}` : '--:--'}</b></div>
          <div className="today-row"><span>Clock in</span><b className="num">{r ? fmtTime(r.clockInAt) : '--:--'}</b></div>
          <div className="today-row"><span>Clock out</span><b className="num">{r?.clockOutAt ? fmtTime(r.clockOutAt) : '--:--'}</b></div>
          {r && <div className="today-row"><span>Location</span><WorkModeBadge loc={r.clockInLocation} mode={r.workMode} showDistance={false} /></div>}
        </div>
        <Link to="/live-attendance" className="btn btn-primary btn-block">
          {!r ? 'Clock in' : r.clockOutAt ? 'View today' : 'Clock out'}
        </Link>
      </section>

      <section className="card shortcuts-card" aria-label="Quick shortcuts">
        <h2 className="card-title">Quick access</h2>
        <div className="shortcuts">
          <Link to="/live-attendance" className="shortcut">
            <span className="shortcut-icon"><Fingerprint size={16} /></span>
            <div><b>Live Attendance</b><span className="muted small">Clock in or out with selfie</span></div>
          </Link>
          <Link to="/my-attendance" className="shortcut">
            <span className="shortcut-icon"><CalendarCheck size={16} /></span>
            <div><b>My Attendance Log</b><span className="muted small">Personal history &amp; photos</span></div>
          </Link>
          {isHr ? (
            <>
              <Link to="/attendance" className="shortcut">
                <span className="shortcut-icon"><ClipboardList size={16} /></span>
                <div><b>Attendance Monitoring</b><span className="muted small">Review daily team check-ins</span></div>
              </Link>
              <Link to="/employees" className="shortcut">
                <span className="shortcut-icon"><Users size={16} /></span>
                <div><b>Employee Directory</b><span className="muted small">Manage profiles &amp; home areas</span></div>
              </Link>
            </>
          ) : (
            <Link to="/help" className="shortcut">
              <span className="shortcut-icon"><CircleHelp size={16} /></span>
              <div><b>Help &amp; Guides</b><span className="muted small">WFH/WFO rules &amp; device setup</span></div>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

function EmployeeOverview() {
  const [rows, setRows] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const from = daysAgoYmd(29);
  const to = todayYmd();

  useEffect(() => {
    api<{ data: Attendance[] }>(`/attendance/me${qs({ from, to })}`)
      .then((r) => setRows(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [from, to]);

  const onTime = rows.filter((r) => r.status === 'ON_TIME').length;
  const late = rows.filter((r) => r.status === 'LATE').length;
  const wfh = rows.filter((r) => (r.clockInLocation?.mode ?? r.workMode) === 'WFH').length;
  const wfo = rows.filter((r) => (r.clockInLocation?.mode ?? r.workMode) === 'WFO').length;
  const completed = rows.filter((r) => r.workMinutes !== null);
  const avgMin = completed.length ? Math.round(completed.reduce((s, r) => s + (r.workMinutes ?? 0), 0) / completed.length) : null;

  const columns: Column<Attendance>[] = [
    { key: 'date', header: 'Date', render: (a) => <b>{fmtDate(a.workDate)}</b> },
    { key: 'in', header: 'Clock in', render: (a) => fmtTime(a.clockInAt) },
    { key: 'out', header: 'Clock out', render: (a) => fmtTime(a.clockOutAt) },
    { key: 'dur', header: 'Hours', render: (a) => fmtDuration(a.workMinutes) },
    { key: 'st', header: 'Status', render: (a) => <Badge tone={a.status === 'LATE' ? 'red' : 'green'}>{a.status === 'LATE' ? 'Late' : 'On time'}</Badge> },
    { key: 'loc', header: 'Location', render: (a) => <WorkModeBadge loc={a.clockInLocation} mode={a.workMode} showDistance={false} /> },
  ];

  return (
    <div className="dash-main">
      {error && <Alert>{error}</Alert>}
      <section className="card summary summary-4" aria-label="Last 30 days summary">
        <div className="sum"><span>Days recorded (30d)</span><b>{loading ? '-' : rows.length}</b><small>{wfh} WFH · {wfo} WFO</small></div>
        <div className="sum"><span>On time</span><b>{loading ? '-' : onTime}</b><small>{rows.length ? `${Math.round((onTime / rows.length) * 100)}% punctuality` : 'No logs yet'}</small></div>
        <div className="sum"><span>Late</span><b>{loading ? '-' : late}</b><small>Shift starts 09:00 WIB</small></div>
        <div className="sum"><span>Avg. work hours</span><b>{loading ? '-' : fmtDuration(avgMin)}</b><small>{completed.length} completed shifts</small></div>
      </section>
      <div className="section-head">
        <h2>Recent attendance</h2>
        <Link to="/my-attendance" className="link">Full log <ArrowRight size={14} /></Link>
      </div>
      <DataTable columns={columns} rows={rows.slice(0, 6)} rowKey={(a) => a.id} loading={loading}
        empty={<EmptyState title="No attendance in the last 30 days" text="Clock in from Live Attendance to start your record." />} />
    </div>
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
  const totalActive = s ? Math.max(s.employees.active, s.today.present + s.today.notClockedIn, 1) : 1;
  const attendanceRate = s ? Math.round((s.today.present / totalActive) * 100) : 0;
  const presentTotal = s ? Math.max(s.today.present, 1) : 1;
  const mode = s?.today.byMode;

  const columns: Column<Attendance>[] = [
    { key: 'name', header: 'Employee', render: (a) => <div className="person"><Avatar name={a.employee?.fullName ?? '?'} size={28} /><div><b>{a.employee?.fullName}</b><span className="muted small">{a.employee?.departmentName}</span></div></div> },
    { key: 'in', header: 'Clock in', render: (a) => fmtTime(a.clockInAt) },
    { key: 'out', header: 'Clock out', render: (a) => fmtTime(a.clockOutAt) },
    { key: 'st', header: 'Status', render: (a) => <Badge tone={a.status === 'LATE' ? 'red' : 'green'}>{a.status === 'LATE' ? 'Late' : 'On time'}</Badge> },
    { key: 'loc', header: 'Location', render: (a) => <WorkModeBadge loc={a.clockInLocation} mode={a.workMode} showDistance={false} /> },
  ];
  return (
    <div className="dash-main">
      {error && <Alert>{error}</Alert>}
      <nav className="card summary" aria-label="Today's numbers">
        <Link to="/employees"><span>Active employees</span><b>{n(s?.employees.active)}</b><small>{s ? `${s.employees.inactive} inactive` : ' '}</small></Link>
        <Link to={link({})}><span>Clocked in</span><b>{n(s?.today.present)}</b><small>{s ? `${mode?.wfh ?? 0} WFH · ${mode?.wfo ?? 0} WFO` : ' '}</small></Link>
        <Link to={link({ status: 'LATE' })}><span>Late</span><b>{n(s?.today.late)}</b><small>{s ? `${s.today.onTime} on time` : ' '}</small></Link>
        <Link to={link({ workMode: 'OUTSIDE' })}><span>Outside</span><b>{n(s ? (mode?.outside ?? 0) + (mode?.unverified ?? 0) : undefined)}</b><small>{s ? `${s.today.clockedOut} clocked out` : ' '}</small></Link>
        <div className="sum"><span>Not clocked in</span><b>{n(s?.today.notClockedIn)}</b><small>{s ? `${attendanceRate}% attendance rate` : ' '}</small></div>
      </nav>

      {s && (
        <section className="card insight-card" aria-label="Attendance breakdown">
          <div className="insight-col">
            <div className="insight-head"><span>Presence &amp; punctuality</span><b className="num">{attendanceRate}% present</b></div>
            <div className="seg-bar" role="img" aria-label={`${s.today.onTime} on time, ${s.today.late} late, ${s.today.notClockedIn} not clocked in`}>
              <span className="seg seg-green" style={{ width: `${(s.today.onTime / totalActive) * 100}%` }} />
              <span className="seg seg-red" style={{ width: `${(s.today.late / totalActive) * 100}%` }} />
              <span className="seg seg-gray" style={{ width: `${(s.today.notClockedIn / totalActive) * 100}%` }} />
            </div>
            <div className="seg-legend">
              <span><i className="dot dot-green" />On time ({s.today.onTime})</span>
              <span><i className="dot dot-red" />Late ({s.today.late})</span>
              <span><i className="dot dot-gray" />Not in ({s.today.notClockedIn})</span>
            </div>
          </div>
          <div className="insight-col">
            <div className="insight-head"><span>Work location mix</span><b className="num">{s.today.present} checked in</b></div>
            <div className="seg-bar" role="img" aria-label={`${mode?.wfh ?? 0} WFH, ${mode?.wfo ?? 0} WFO, ${(mode?.outside ?? 0) + (mode?.unverified ?? 0)} outside or unverified`}>
              <span className="seg seg-green" style={{ width: `${((mode?.wfh ?? 0) / presentTotal) * 100}%` }} />
              <span className="seg seg-blue" style={{ width: `${((mode?.wfo ?? 0) / presentTotal) * 100}%` }} />
              <span className="seg seg-amber" style={{ width: `${(((mode?.outside ?? 0) + (mode?.unverified ?? 0)) / presentTotal) * 100}%` }} />
            </div>
            <div className="seg-legend">
              <span><i className="dot dot-green" />WFH ({mode?.wfh ?? 0})</span>
              <span><i className="dot dot-blue" />WFO ({mode?.wfo ?? 0})</span>
              <span><i className="dot dot-amber" />Outside ({(mode?.outside ?? 0) + (mode?.unverified ?? 0)})</span>
            </div>
          </div>
        </section>
      )}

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
  const isHr = user?.role === 'HR_ADMIN';
  return (
    <>
      <PageHeader showOnPhone title={`${greeting()}, ${employee?.fullName.split(' ')[0] ?? ''}`} subtitle={fmtDate(todayYmd(), { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} />
      <div className="dash-grid">
        <TodayWidget isHr={isHr} />
        {isHr ? <HrOverview /> : <EmployeeOverview />}
      </div>
    </>
  );
}
