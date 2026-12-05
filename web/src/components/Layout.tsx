import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { CalendarCheck, ClipboardList, Fingerprint, LayoutDashboard, LogOut, Menu, Users, X } from 'lucide-react';
import { useAuth } from '../auth';
import { Avatar } from './ui';

// Talenta-like shell: white sidebar with grouped menus, top bar with the signed-in person.
export function Layout() {
  const { user, employee, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const isHr = user?.role === 'HR_ADMIN';
  const item = (to: string, label: string, icon: JSX.Element) => (
    <NavLink to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
      {icon}<span>{label}</span>
    </NavLink>
  );
  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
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
      {open && <div className="sidebar-scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X size={20} /> : <Menu size={20} />}</button>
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
    </div>
  );
}
