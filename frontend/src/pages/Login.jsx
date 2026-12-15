import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, MapPinCheckInside } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login } = useAuth(); const location = useLocation();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  if (user) return <Navigate to={location.state?.from || '/'} replace />;
  async function submit(event) {
    event.preventDefault(); setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    try { await login({ email, password }); }
    catch (e) { setError(e.response?.data?.error?.message || 'Unable to sign in. Check your connection and try again.'); }
    finally { setBusy(false); }
  }
  return <main className="login-page">
    <section className="login-story">
      <div className="login-brand"><span className="brand-mark"><MapPinCheckInside size={20} /></span>Northstar<span className="brand-accent"> / Attend</span></div>
      <div className="login-story-copy"><div className="story-chip"><span /> ATTENDANCE, WITHIN REACH</div><h1>Start the day<br />in the right place.</h1><p>Clear check-ins, a reliable attendance record, and a better view of every working day.</p><div className="story-rule"><span>01</span><div><strong>One deliberate location check</strong><small>GPS is requested only when you check in or out.</small></div></div></div>
      <div className="story-foot">NORTHSTAR WORKSPACE <span>•</span> BUILT FOR THE WORKDAY</div>
      <div className="story-grid" aria-hidden="true" />
    </section>
    <section className="login-panel"><form className="login-card" onSubmit={submit}>
      <div className="mobile-login-brand"><span className="brand-mark"><MapPinCheckInside size={19} /></span>Northstar / Attend</div>
      <div className="form-eyebrow">EMPLOYEE & ADMIN ACCESS</div><h2>Welcome back</h2><p className="form-intro">Sign in to continue to your attendance workspace.</p>
      <label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="username" placeholder="name@company.com" /></label>
      <label>Password<div className="password-control"><input type={show ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" placeholder="Enter your password" /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
      {error && <div className="alert" role="alert">{error}</div>}
      <button className="button button-primary sign-in-button" disabled={busy}>{busy ? 'Signing in…' : <>Sign in <ArrowRight size={17} /></>}</button>
      <div className="login-footnote"><span className="secure-dot" /> Access is managed by your workspace administrator.</div>
    </form><footer className="login-footer">© {new Date().getFullYear()} Northstar Attendance</footer></section>
  </main>;
}
