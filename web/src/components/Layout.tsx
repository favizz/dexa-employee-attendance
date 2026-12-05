import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Building2, CalendarCheck, ChevronDown, CircleHelp, ClipboardList, Clock, Fingerprint, Home, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { useAuth } from '../auth';
import { fmtDate, todayYmd } from '../format';
import { Avatar } from './ui';

const TITLES: Record<string, string> = {
  '/dashboard': 'Home', '/live-attendance': 'Live Attendance', '/my-attendance': 'My Attendance Log',
  '/employees': 'Employee Directory', '/attendance': 'Attendance Monitoring', '/help': 'Help',
};

function ProfileMenu() {
  const { user, employee, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const role = user?.role === 'HR_ADMIN' ? 'HR Admin' : 'Employee';
  return (
    <div className="profile" ref={ref}>
      <button className="profile-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu">
        <Avatar name={employee?.fullName ?? '?'} size={30} />
        <span className="profile-name"><b>{employee?.fullName}</b><span>{employee?.jobPosition}</span></span>
        <ChevronDown size={16} className="muted" />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head"><b>{employee?.fullName}</b><span>{employee?.email}</span><span>{employee?.employeeCode} · {role}</span></div>
          <Link className="menu-item" role="menuitem" to="/help" onClick={() => setOpen(false)}><CircleHelp size={16} /> Help</Link>
          <button className="menu-item" role="menuitem" onClick={logout}><LogOut size={16} /> Sign out</button>
        </div>
      )}
    </div>
  );
}

// Talenta-like shell. Desktop: sidebar with grouped menus and a top bar. Phone: page title on top, tabs at the bottom.
export function Layout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isHr = user?.role === 'HR_ADMIN';
  const pageTitle = TITLES[pathname] ?? 'Dexa HR';
  const item = (to: string, label: string, icon: JSX.Element) => (
    <NavLink to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>{icon}<span>{label}</span></NavLink>
  );
  const tab = (to: string, label: string, icon: JSX.Element) => (
    <NavLink to={to} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>{icon}<span>{label}</span></NavLink>
  );
  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/dashboard" className="brand"><span className="brand-mark">D</span>Dexa HR</NavLink>
        <nav className="nav" aria-label="Sidebar">
          {item('/dashboard', 'Dashboard', <LayoutDashboard size={16} />)}
          <p className="nav-group">Time management</p>
          {item('/live-attendance', 'Live Attendance', <Fingerprint size={16} />)}
          {item('/my-attendance', 'My Attendance Log', <CalendarCheck size={16} />)}
          {isHr && (
            <>
              <p className="nav-group">HR admin</p>
              {item('/employees', 'Employee Directory', <Users size={16} />)}
              {item('/attendance', 'Attendance Monitoring', <ClipboardList size={16} />)}
            </>
          )}
        </nav>
        <div className="sidebar-foot"><NavLink to="/help" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><CircleHelp size={16} /><span>Help</span></NavLink></div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <span className="company"><Building2 size={15} /> Dexa Group</span>
            <span className="topbar-sep" aria-hidden>/</span>
            <span className="topbar-crumb">{pageTitle}</span>
          </div>
          <div className="topbar-title-wrap">
            <span className="brand-mark brand-mark-sm" aria-hidden>D</span>
            <span className="topbar-title">{pageTitle}</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-meta" title="Company shift schedule (Asia/Jakarta)"><Clock size={13} /> {fmtDate(todayYmd(), { weekday: 'short', day: '2-digit', month: 'short' })} · 09:00–18:00 WIB</span>
            <ProfileMenu />
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
      <nav className="tabbar" aria-label="Main">
        {tab('/dashboard', 'Home', <Home size={20} />)}
        {tab('/live-attendance', 'Attendance', <Fingerprint size={20} />)}
        {tab('/my-attendance', 'My Log', <CalendarCheck size={20} />)}
        {isHr && tab('/employees', 'Employees', <Users size={20} />)}
        {isHr && tab('/attendance', 'Monitoring', <ClipboardList size={20} />)}
        {!isHr && tab('/help', 'Help', <CircleHelp size={20} />)}
      </nav>
    </div>
  );
}
