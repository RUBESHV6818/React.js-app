import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowUpRight, CalendarCheck2, Check, Clock3, MapPin, MapPinCheckInside, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDuration, formatTime, haversine, todayLocal } from '../utils/format';
import SectionHeading from '../components/SectionHeading';
import StatCard from '../components/StatCard';

const thisMonth = () => `${todayLocal().slice(0, 7)}-01`;
function gpsMessage(error) {
  if (error?.code === 1) return 'Location permission is blocked. Allow location access in your browser, then try again.';
  if (error?.code === 2) return 'Your device could not determine a location. Check that device location is enabled.';
  if (error?.code === 3) return 'Location took too long to load. Try again near a window or outdoors.';
  return error?.message || 'Could not get your location. Check your browser settings and try again.';
}
function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This browser does not support location services.'));
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 });
  });
}

function EmployeeDashboard() {
  const [today, setToday] = useState(null); const [history, setHistory] = useState([]); const [presentDays, setPresentDays] = useState(0);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [gps, setGps] = useState(null);
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [todayResult, historyResult] = await Promise.all([
        api.get('/attendance/today'), api.get('/attendance/my', { params: { from: thisMonth(), to: todayLocal(), limit: 100 } }),
      ]);
      setToday(todayResult.data.data); setHistory(historyResult.data.data.items); setPresentDays(historyResult.data.data.pagination.total);
    } catch (e) { setError(e.response?.data?.error?.message || 'Could not load your attendance. Try again.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const office = today?.office; const record = today?.attendance;
  const openSession = record && !record.checkOut;
  const complete = record?.checkOut;
  const distance = gps && office ? Math.round(haversine(gps.latitude, gps.longitude, office.latitude, office.longitude)) : null;
  const withinFence = distance !== null && distance <= Number(office?.radiusMeters);
  const accurate = gps && gps.accuracy <= Number(today?.maxAccuracyMeters || 100);

  async function markAttendance(action) {
    setError(''); setNotice(''); setGps(null); setBusy(true);
    try {
      if (!office) throw new Error('Your administrator needs to assign an office before you can mark attendance.');
      if (!office.isActive) throw new Error('Your assigned office is inactive. Contact your administrator.');
      setNotice('Getting a fresh GPS reading…');
      const position = await currentPosition();
      const reading = { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy };
      setGps(reading); setNotice('');
      if (!accurate && reading.accuracy > Number(today?.maxAccuracyMeters || 100)) throw new Error(`GPS accuracy is ${Math.round(reading.accuracy)} m. The limit is ${today?.maxAccuracyMeters || 100} m. Try again in an open area.`);
      const estimate = Math.round(haversine(reading.latitude, reading.longitude, office.latitude, office.longitude));
      if (estimate > office.radiusMeters) throw new Error(`You are about ${estimate} m away. Move within ${office.radiusMeters} m of ${office.name} and try again.`);
      const response = await api.post(`/attendance/${action}`, reading);
      setNotice(response.data.data.message); await refresh();
    } catch (e) { setNotice(''); setError(e.response?.data?.error?.message || gpsMessage(e)); }
    finally { setBusy(false); }
  }

  if (loading && !today) return <div className="loading-card"><span className="spinner" /> Loading your attendance…</div>;
  return <>
    <SectionHeading eyebrow="YOUR WORKDAY" title="Good day, let’s get started." description={new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())} />
    <div className="stats-grid stats-grid-3">
      <StatCard label="Today" value={complete ? 'Complete' : openSession ? 'Checked in' : 'Not checked in'} note={record?.checkIn ? `Started at ${formatTime(record.checkIn)}` : 'Your day begins with a location check'} icon={CalendarCheck2} tone={complete ? 'green' : 'blue'} />
      <StatCard label="Time on site" value={record?.totalWorkingMinutes !== null && record?.totalWorkingMinutes !== undefined ? formatDuration(record.totalWorkingMinutes) : openSession ? 'In progress' : '—'} note={record?.checkOut ? `Finished at ${formatTime(record.checkOut)}` : openSession ? 'Updates after check-out' : 'Recorded by the server'} icon={Clock3} tone="amber" />
      <StatCard label="Present this month" value={presentDays} note="Recorded attendance days" icon={Activity} tone="violet" />
    </div>

    <section className="attendance-action-card">
      <div className="attendance-action-main">
        <div className="action-heading-row"><div><div className="section-eyebrow">LOCATION CHECK</div><h2>Mark your attendance</h2></div><span className={`status-pill ${complete ? 'good' : openSession ? 'working' : 'neutral'}`}><i />{complete ? 'Day completed' : openSession ? 'On the clock' : 'Not started'}</span></div>
        <p className="action-copy">Your location is requested only when you press the button. The server checks the reading against your assigned office before saving attendance.</p>
        <div className="office-info"><span className="office-icon"><MapPin size={18} /></span><div><span>ASSIGNED OFFICE</span><strong>{office?.name || 'No office assigned'}</strong><small>{office?.address || 'Ask your administrator to assign an office.'}</small></div>{office && <span className="radius-label">{office.radiusMeters} m boundary</span>}</div>
        {gps && <div className={`location-reading ${accurate && withinFence ? 'reading-good' : 'reading-warn'}`}><span className="reading-dot" /><div><strong>{accurate && withinFence ? 'Inside the office boundary' : !accurate ? 'GPS needs a clearer reading' : 'Outside the office boundary'}</strong><small>Accuracy ±{Math.round(gps.accuracy)} m{distance !== null ? ` · ${distance} m from office` : ''}</small></div></div>}
        {error && <div className="alert" role="alert">{error}</div>}{notice && <div className="notice" role="status"><Check size={15} />{notice}</div>}
        <button className="button button-primary attendance-button" disabled={busy || complete} onClick={() => markAttendance(openSession ? 'check-out' : 'check-in')}>
          {busy ? <><span className="button-spinner" /> Checking location…</> : complete ? <><Check size={17} /> Attendance complete</> : openSession ? <><MapPinCheckInside size={17} /> Check out</> : <><MapPinCheckInside size={17} /> Check in from office</>}
        </button>
        <div className="privacy-note"><ShieldCheck size={15} /> Location is used for this attendance action; continuous tracking is not used.</div>
      </div>
      <div className="attendance-action-side"><div className="today-label">TODAY’S RECORD</div>{record ? <><div className="time-pair"><span>Check-in</span><strong>{formatTime(record.checkIn)}</strong></div><div className="time-divider" /><div className="time-pair"><span>Check-out</span><strong>{formatTime(record.checkOut)}</strong></div><div className="time-divider" /><div className="time-pair"><span>Work duration</span><strong>{formatDuration(record.totalWorkingMinutes)}</strong></div></> : <div className="empty-today"><span className="empty-clock"><Clock3 size={21} /></span><strong>No check-in yet</strong><span>Your first location-verified check-in will appear here.</span></div>}<div className="today-foot">Times shown in Asia/Kolkata</div></div>
    </section>

    <section className="panel attendance-history-panel"><div className="panel-heading"><div><div className="section-eyebrow">YOUR ACTIVITY</div><h2>Recent attendance</h2></div><Link to="/attendance" className="text-link">View history <ArrowUpRight size={15} /></Link></div>
      {history.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>DATE</th><th>OFFICE</th><th>CHECK-IN</th><th>CHECK-OUT</th><th>WORKED</th><th>STATUS</th></tr></thead><tbody>{history.slice(0, 5).map(row => <tr key={row.id}><td>{formatDate(row.attendanceDate)}</td><td>{row.officeName}</td><td>{formatTime(row.checkIn)}</td><td>{formatTime(row.checkOut)}</td><td>{formatDuration(row.totalWorkingMinutes)}</td><td><span className={`table-status ${row.checkOut ? 'complete' : 'open'}`}>{row.checkOut ? 'Complete' : 'In progress'}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-state-icon"><CalendarCheck2 size={20} /></span><strong>No attendance history yet</strong><p>Your completed workdays will appear here.</p></div>}
    </section>
  </>;
}

function AdminDashboard() {
  const [summary, setSummary] = useState(null); const [recent, setRecent] = useState([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => { try { const [a,b] = await Promise.all([api.get('/admin/attendance/overview'),api.get('/admin/attendance',{params:{limit:6}})]); setSummary(a.data.data); setRecent(b.data.data.items); } catch (e) { setError(e.response?.data?.error?.message || 'Could not load attendance overview.'); } finally { setLoading(false); } }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return <>
    <SectionHeading eyebrow="ADMINISTRATION" title="Attendance overview" description="A clear picture of today’s attendance across your team." action={<Link to="/reports" className="button button-secondary">View reports <ArrowUpRight size={16} /></Link>} />
    {error && <div className="alert">{error} <button className="inline-action" onClick={refresh}>Retry</button></div>}
    <div className="stats-grid stats-grid-4">
      <StatCard label="Active employees" value={summary?.totalEmployees ?? (loading ? '—' : 0)} note="Enabled employee accounts" icon={Users} tone="blue" />
      <StatCard label="Present today" value={summary?.presentToday ?? (loading ? '—' : 0)} note={summary ? `${summary.attendancePercent}% of active employees` : 'Attendance recorded today'} icon={CalendarCheck2} tone="green" />
      <StatCard label="Currently checked in" value={summary?.currentlyCheckedIn ?? (loading ? '—' : 0)} note="Open attendance sessions" icon={Clock3} tone="amber" />
      <StatCard label="Not yet present" value={summary?.absentToday ?? (loading ? '—' : 0)} note="No check-in recorded today" icon={Activity} tone="violet" />
    </div>
    <div className="admin-shortcuts"><Link to="/employees" className="shortcut-card"><span className="shortcut-icon violet"><Users size={19} /></span><div><strong>Manage employees</strong><small>Add accounts, assign offices, update access.</small></div><ArrowUpRight size={17} /></Link><Link to="/offices" className="shortcut-card"><span className="shortcut-icon blue"><MapPin size={19} /></span><div><strong>Configure offices</strong><small>Set the office pin and attendance boundary.</small></div><ArrowUpRight size={17} /></Link></div>
    <section className="panel"><div className="panel-heading"><div><div className="section-eyebrow">LATEST ACTIVITY</div><h2>Recent attendance</h2></div><Link to="/attendance" className="text-link">All attendance <ArrowUpRight size={15} /></Link></div>
      {recent.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>EMPLOYEE</th><th>OFFICE</th><th>DATE</th><th>CHECK-IN</th><th>CHECK-OUT</th><th>WORKED</th><th>STATUS</th></tr></thead><tbody>{recent.map(row=><tr key={row.id}><td><strong>{row.employeeName}</strong><small className="cell-sub">{row.employeeId}</small></td><td>{row.officeName}</td><td>{formatDate(row.attendanceDate)}</td><td>{formatTime(row.checkIn)}</td><td>{formatTime(row.checkOut)}</td><td>{formatDuration(row.totalWorkingMinutes)}</td><td><span className={`table-status ${row.checkOut ? 'complete' : 'open'}`}>{row.checkOut ? 'Complete' : 'In progress'}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-state-icon"><CalendarCheck2 size={20} /></span><strong>No attendance activity yet</strong><p>Once employees check in, their activity will appear here.</p></div>}
    </section>
  </>;
}

export default function Dashboard() { const { user } = useAuth(); return user?.role === 'admin' ? <AdminDashboard /> : <EmployeeDashboard />; }
