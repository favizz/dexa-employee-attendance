import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlarmClock, ArrowRight, CheckCircle2, Clock4, Fingerprint, LogOut, UserX, Users } from 'lucide-react';
import { api, qs } from '../api';
import { useAuth } from '../auth';
import { Column, DataTable } from '../components/DataTable';
import { Alert, Avatar, Badge, EmptyState, PageHeader } from '../components/ui';
import { fmtDate, fmtTime, todayYmd } from '../format';
import type { Attendance, Paged, Schedule } from '../types';

interface Summary { employees: { total: number; active: number; inactive: number }; today: { date: string; present: number; onTime: number; late: number; clockedOut: number; notClockedIn: number } }

const greeting = () => { const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: 'numeric', hourCycle: 'h23' }).format(new Date())); return h < 11 ? 'Good morning' : h < 15 ? 'Good afternoon' : 'Good evening'; };

function Stat({ icon, label, value, tone }: { icon: JSX.Element; label: string; value: number | string; tone: string }) {
  return (
    <div className="stat card">
      <span className={`stat-icon tone-${tone}`}>{icon}</span>
      <div><span className="muted">{label}</span><b>{value}</b></div>
    </div>
  );
}

function HrDashboard() {
  const [s, setS] = useState<Summary | null>(null);
  const [recent, setRecent] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const today = todayYmd();
    Promise.all([api<Summary>('/dashboard/summary'), api<Paged<Attendance>>(`/attendance${qs({ from: today, to: today, limit: 6 })}`)])
      .then(([sum, r]) => { setS(sum); setRecent(r.data); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  const columns: Column<Attendance>[] = [
    { key: 'name', header: 'Employee', render: (a) => <div className="person"><Avatar name={a.employee?.fullName ?? '?'} size={30} /><div><b>{a.employee?.fullName}</b><span className="muted small">{a.employee?.departmentName}</span></div></div> },
    { key: 'in', header: 'Clock in', render: (a) => fmtTime(a.clockInAt) },
    { key: 'out', header: 'Clock out', render: (a) => fmtTime(a.clockOutAt) },
    { key: 'st', header: 'Status', render: (a) => <Badge tone={a.status === 'LATE' ? 'red' : 'green'}>{a.status === 'LATE' ? 'Late' : 'On time'}</Badge> },
  ];
  return (
    <>
      {error && <Alert>{error}</Alert>}
      <div className="stats">
        <Stat icon={<Users size={20} />} label="Active employees" value={s?.employees.active ?? '-'} tone="blue" />
        <Stat icon={<CheckCircle2 size={20} />} label="Clocked in today" value={s?.today.present ?? '-'} tone="green" />
        <Stat icon={<AlarmClock size={20} />} label="Late today" value={s?.today.late ?? '-'} tone="red" />
        <Stat icon={<UserX size={20} />} label="Not clocked in" value={s?.today.notClockedIn ?? '-'} tone="amber" />
        <Stat icon={<LogOut size={20} />} label="Clocked out" value={s?.today.clockedOut ?? '-'} tone="gray" />
      </div>
      <div className="section-head">
        <h3>Today's clock-ins</h3>
        <Link to="/attendance" className="link">View all attendance <ArrowRight size={14} /></Link>
      </div>
      <DataTable columns={columns} rows={recent} rowKey={(a) => a.id} loading={loading}
        empty={<EmptyState icon={<Clock4 size={28} />} title="Nobody has clocked in yet today" />} />
    </>
  );
}

function EmployeeHome() {
  const [today, setToday] = useState<{ schedule: Schedule; record: Attendance | null } | null>(null);
  useEffect(() => { api<{ schedule: Schedule; record: Attendance | null }>('/attendance/today').then(setToday).catch(() => {}); }, []);
  const r = today?.record;
  return (
    <div className="home-card card">
      <span className="stat-icon tone-blue"><Fingerprint size={22} /></span>
      <div className="home-text">
        <b>{!r ? "You haven't clocked in today" : r.clockOutAt ? `You worked today from ${fmtTime(r.clockInAt)} to ${fmtTime(r.clockOutAt)}` : `Clocked in at ${fmtTime(r.clockInAt)}. Don't forget to clock out.`}</b>
        <span className="muted">{today ? `Schedule ${today.schedule.shiftStart} - ${today.schedule.shiftEnd}` : ''}</span>
      </div>
      <Link to="/live-attendance" className="btn btn-primary">Open Live Attendance</Link>
    </div>
  );
}

export function Dashboard() {
  const { user, employee } = useAuth();
  return (
    <>
      <PageHeader title={`${greeting()}, ${employee?.fullName.split(' ')[0] ?? ''}`} subtitle={fmtDate(todayYmd(), { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} />
      {user?.role === 'HR_ADMIN' ? <><EmployeeHome /><HrDashboard /></> : <EmployeeHome />}
    </>
  );
}
