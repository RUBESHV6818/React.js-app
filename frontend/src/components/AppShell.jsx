import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Activity, CalendarDays, Clock3, FileBarChart2, LayoutDashboard, LogOut, MapPinned, Menu, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const adminLinks = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/offices', label: 'Office locations', icon: MapPinned },
  { to: '/attendance', label: 'Attendance', icon: CalendarDays },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
];
const employeeLinks = [
  { to: '/', label: 'My day', icon: LayoutDashboard, end: true },
  { to: '/attendance', label: 'My attendance', icon: CalendarDays },
];
const titles = { '/': 'Overview', '/employees': 'Employees', '/offices': 'Office locations', '/attendance': 'Attendance', '/reports': 'Reports' };

export default function AppShell() {
  const { user, logout } = useAuth(); const [open, setOpen] = useState(false); const location = useLocation();
  const links = user?.role === 'admin' ? adminLinks : employeeLinks;
  return <div className="workspace-shell">
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><span className="brand-mark"><Activity size={19} /></span><span>Northstar<span className="brand-accent"> / Attend</span></span><button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={18} /></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-help"><span className="help-icon"><Clock3 size={16} /></span><div><strong>Location is checked on demand</strong><small>GPS is read only when you mark attendance.</small></div></div>
      <div className="sidebar-user"><div className="user-avatar">{user?.name?.slice(0, 1)?.toUpperCase() || 'U'}</div><div className="sidebar-user-text"><strong>{user?.name}</strong><span>{user?.role === 'admin' ? 'Administrator' : user?.employeeId || 'Employee'}</span></div><button className="quiet-icon" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={17} /></button></div>
    </aside>
    {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close navigation" />}
    <div className="main-column">
      <header className="topbar"><button className="mobile-menu" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="topbar-title"><span className="topbar-kicker">NORTHSTAR / ATTENDANCE</span><strong>{titles[location.pathname] || 'Workspace'}</strong></div><div className="topbar-date">{new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date())}</div></header>
      <main className="page-content"><Outlet /></main>
    </div>
  </div>;
}
