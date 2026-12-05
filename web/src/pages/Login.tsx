import { FormEvent, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff, Fingerprint } from 'lucide-react';
import { warmUp } from '../api';
import { useAuth } from '../auth';
import { Alert, Button, Field, Input } from '../components/ui';
import { LIMITS } from '../limits';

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
      <section className="login-hero">
        <div className="brand brand-light"><span className="brand-mark">D</span><span>Dexa <b>HR</b></span></div>
        <div>
          <h1>Work from anywhere,<br />clock in from here.</h1>
          <p>Record your WFH attendance with a selfie in seconds. HR sees it the moment you clock in.</p>
        </div>
        <div className="hero-card">
          <Fingerprint size={22} />
          <div><b>Live Attendance</b><span>Clock in · 08:57 · On time</span></div>
        </div>
      </section>
      <section className="login-panel">
        <form className="login-form" onSubmit={submit} noValidate>
          <h2>Sign in</h2>
          <p className="muted">Use your company email.</p>
          {error && <Alert>{error}</Alert>}
          <Field label="Email">{(id) => <Input id={id} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={LIMITS.email.max} placeholder="name@dexa.test" required autoFocus />}</Field>
          <Field label="Password">{(id) => (
            <div className="input-wrap">
              <Input id={id} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={LIMITS.password.max} required />
              <button type="button" className="input-addon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
          )}</Field>
          <Button type="submit" loading={busy} className="btn-block" disabled={!email || !password}>Sign in</Button>
          <div className="demo-accounts">
            <p>Demo accounts (password <code>Password123!</code>)</p>
            <button type="button" onClick={() => { setEmail('hr@dexa.test'); setPassword('Password123!'); }}>HR admin · hr@dexa.test</button>
            <button type="button" onClick={() => { setEmail('budi@dexa.test'); setPassword('Password123!'); }}>Employee · budi@dexa.test</button>
          </div>
        </form>
      </section>
    </div>
  );
}
