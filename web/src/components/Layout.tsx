import { NavLink, Outlet } from 'react-router-dom';
import { CalendarCheck, ClipboardList, Fingerprint, Home, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { useAuth } from '../auth';
import { Avatar } from './ui';

// Talenta-like shell. Desktop: white sidebar with grouped menus and a top bar.
// Phone: a blue top bar and a bottom tab bar with Live Attendance as the big middle button, like Talenta's mobile app.
export function Layout() {
  const { user, employee, logout } = useAuth();
  const isHr = user?.role === 'HR_ADMIN';
  const item = (to: string, label: string, icon: JSX.Element) => (
    <NavLink to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
      {icon}<span>{label}</span>
    </NavLink>
  );
  const tab = (to: string, label: string, icon: JSX.Element) => (
    <NavLink to={to} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
      {icon}<span>{label}</span>
    </NavLink>
  );
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">D</span><span>Dexa <b>HR</b></span></div>
        <nav>
          {item('/dashboard', 'Dashboard', <LayoutDashboard size={18} />)}
          <p className="nav-group">Time Management</p>
          {item('/live-attendance', 'Live Attendance', <Fingerprint size={18} />)}
          {item('/my-attendance', 'My Attendance Log', <CalendarCheck size={18} />)}
          {isHr && (
            <>
              <p className="nav-group">HR Admin</p>
              {item('/employees', 'Employee Directory', <Users size={18} />)}
              {item('/attendance', 'Attendance Monitoring', <ClipboardList size={18} />)}
            </>
          )}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <span className="brand topbar-brand"><span className="brand-mark">D</span><span>Dexa <b>HR</b></span></span>
          <span className="company">Dexa Group</span>
          <div className="topbar-user">
            <div className="who">
              <span className="who-name">{employee?.fullName}</span>
              <span className="who-role">{employee?.jobPosition}{isHr ? ' · HR Admin' : ''}</span>
            </div>
            <Avatar name={employee?.fullName ?? '?'} size={34} />
            <button className="icon-btn" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
      <nav className={`tabbar ${isHr ? 'tabbar-5' : ''}`} aria-label="Main">
        {tab('/dashboard', 'Home', <Home size={20} />)}
        {isHr && tab('/employees', 'Employees', <Users size={20} />)}
        <NavLink to="/live-attendance" className={({ isActive }) => `tab tab-main ${isActive ? 'active' : ''}`}>
          <span className="tab-fab"><Fingerprint size={24} /></span><span>Attendance</span>
        </NavLink>
        {isHr && tab('/attendance', 'Monitoring', <ClipboardList size={20} />)}
        {tab('/my-attendance', 'My Log', <CalendarCheck size={20} />)}
      </nav>
    </div>
  );
}
