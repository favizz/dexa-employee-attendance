import { FormEvent, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Camera, ClipboardCheck, Eye, EyeOff, MapPin } from 'lucide-react';
import { warmUp } from '../api';
import { useAuth } from '../auth';
import { Alert, Button, Field, Input } from '../components/ui';
import { LIMITS } from '../limits';

const DEMO = [{ label: 'HR admin', email: 'hr@dexa.test' }, { label: 'Employee', email: 'budi@dexa.test' }];
// The demo accounts are public on purpose for this test. A real deployment builds with VITE_SHOW_DEMO_ACCOUNTS=false.
const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== 'false';

export function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { warmUp(); }, []); // start the API while the person types
  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await login(email, password); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="login">
      <div className="login-shell">
        <aside className="login-aside card" aria-label="About Dexa HR">
          <div className="brand"><span className="brand-mark">D</span>Dexa HR</div>
          <h2>Workforce &amp; Live Attendance</h2>
          <p className="muted">Daily check-ins and HR attendance monitoring for Dexa Group teams working from home or the office.</p>
          <ul className="login-features">
            <li><Camera size={16} /><span><b>Selfie verification</b><small>Live portrait capture with server-side timestamping</small></span></li>
            <li><MapPin size={16} /><span><b>WFH &amp; WFO detection</b><small>Automatic home, office, and outside location tagging</small></span></li>
            <li><ClipboardCheck size={16} /><span><b>Real-time HR monitoring</b><small>Read-only audit log with photo review and filters</small></span></li>
          </ul>
          <div className="login-aside-foot">Standard shift · 09:00 – 18:00 WIB</div>
        </aside>

        <div className="login-box">
          <div className="brand login-mobile-brand"><span className="brand-mark">D</span>Dexa HR</div>
          <form className="login-form card" onSubmit={submit} noValidate>
            <h1>Sign in</h1>
            <p className="muted">Use your Dexa Group work email.</p>
            {error && <Alert>{error}</Alert>}
            <Field label="Email">{(id) => <Input id={id} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={LIMITS.email.max} placeholder="name@dexa.test" required autoFocus />}</Field>
            <Field label="Password">{(id) => (
              <div className="input-wrap">
                <Input id={id} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={LIMITS.password.max} required />
                <button type="button" className="input-addon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            )}</Field>
            <Button type="submit" loading={busy} className="btn-block btn-lg" disabled={!email || !password}>Sign in</Button>
          </form>
          {SHOW_DEMO && <div className="demo-accounts card">
            <p>Demo accounts, password <code>Password123!</code></p>
            <div>{DEMO.map((d) => (
              <Button key={d.email} type="button" variant="secondary" className="btn-sm" onClick={() => { setEmail(d.email); setPassword('Password123!'); }}>{d.label}: {d.email}</Button>
            ))}</div>
          </div>}
          <p className="login-foot">Dexa Group · Work from home attendance</p>
        </div>
      </div>
    </div>
  );
}
