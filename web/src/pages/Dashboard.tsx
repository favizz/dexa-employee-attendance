import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Fingerprint } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { PageHeader } from '../components/ui';
import { fmtDate, fmtTime, todayYmd } from '../format';
import type { Attendance, Schedule } from '../types';

const greeting = () => { const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: 'numeric', hourCycle: 'h23' }).format(new Date())); return h < 11 ? 'Good morning' : h < 15 ? 'Good afternoon' : 'Good evening'; };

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
  const { employee } = useAuth();
  return (
    <>
      <PageHeader title={`${greeting()}, ${employee?.fullName.split(' ')[0] ?? ''}`} subtitle={fmtDate(todayYmd(), { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} />
      <EmployeeHome />
    </>
  );
}
