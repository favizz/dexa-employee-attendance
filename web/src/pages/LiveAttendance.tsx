import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2, LogIn, LogOut } from 'lucide-react';
import { api, qs } from '../api';
import { AuthImage } from '../components/AuthImage';
import { CameraCapture } from '../components/CameraCapture';
import { LiveClock } from '../components/LiveClock';
import { useToast } from '../components/Toast';
import { useWorkLocation, WorkLocationPanel } from '../components/WorkLocation';
import { WorkModeBadge } from '../components/WorkModeBadge';
import { Alert, Badge, Button, Field, Input, Modal, PageHeader } from '../components/ui';
import { daysAgoYmd, fmtDate, fmtDuration, fmtTime, shiftRange, timeSpan, todayYmd, TZ, WORK_MODE_LABEL } from '../format';
import { LIMITS } from '../limits';
import { appendFix } from '../location';
import type { Attendance, Schedule } from '../types';

type Kind = 'in' | 'out';

export function LiveAttendance() {
  const toast = useToast();
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [record, setRecord] = useState<Attendance | null>(null);
  const [recent, setRecent] = useState<Attendance[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Kind | null>(null);
  const location = useWorkLocation();
  const located = location.state.status === 'ready';

  const load = useCallback(() => {
    api<{ schedule: Schedule; record: Attendance | null }>('/attendance/today')
      .then((r) => { setSchedule(r.schedule); setRecord(r.record); setLoadError(null); })
      .catch((e) => setLoadError(e.message));
    api<{ data: Attendance[] }>(`/attendance/me${qs({ from: daysAgoYmd(6), to: todayYmd() })}`)
      .then((r) => setRecent(r.data))
      .catch(() => {});
  }, []);
  useEffect(load, [load]);

  const open = (k: Kind) => { setKind(k); setPhoto(null); setNote(''); setSubmitError(null); };
  const close = () => !busy && setKind(null);

  const submit = async () => {
    if (!kind || !photo) return;
    setBusy(true); setSubmitError(null);
    const fix = await location.freshFix();
    if (!fix) { setBusy(false); setSubmitError('Your location was older than a minute and is being checked again. Submit once it shows where you are.'); return; }
    const form = new FormData();
    form.append('photo', photo);
    appendFix(form, fix);
    if (note.trim()) form.append('note', note.trim());
    try {
      const r = await api<Attendance>(`/attendance/clock-${kind}`, { method: 'POST', body: form });
      setRecord(r); setKind(null); load();
      const mode = kind === 'in' ? r.clockInLocation?.mode : r.clockOutLocation?.mode;
      const where = mode ? ` · ${WORK_MODE_LABEL[mode]}` : '';
      toast('success', kind === 'in' ? `Clocked in at ${fmtTime(r.clockInAt)} WIB${where}` : `Clocked out at ${fmtTime(r.clockOutAt)} WIB${where}`);
    } catch (e) { setSubmitError((e as Error).message); load(); } finally { setBusy(false); }
  };

  // Clocking out before the shift ends is allowed but called out (Nielsen #5 error prevention).
  const nowMinutes = () => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number); return h * 60 + m; };
  const shiftEndMinutes = schedule ? Number(schedule.shiftEnd.slice(0, 2)) * 60 + Number(schedule.shiftEnd.slice(3, 5)) : 0;
  const early = kind === 'out' && !!schedule && nowMinutes() < shiftEndMinutes;
  const clockedIn = !!record;
  const clockedOut = !!record?.clockOutAt;
  const pastDays = recent.filter((a) => a.workDate !== (schedule?.workDate ?? todayYmd())).slice(0, 5);

  return (
    <>
      <PageHeader title="Live Attendance" subtitle="Clock in when you start work and clock out when you finish. The time comes from the server." />
      {loadError && <Alert>{loadError}</Alert>}
      <div className="live-grid">
        <section className="card live-card">
          <div className="live-head">
            <LiveClock serverTime={schedule?.serverTime} />
            {!record ? <Badge tone="gray">Not clocked in</Badge> : clockedOut ? <Badge tone="blue">Completed</Badge> : <Badge tone="green">On shift</Badge>}
          </div>
          <div className="schedule">
            <CalendarClock size={18} />
            <div>
              <span className="muted">Normal shift · {schedule ? fmtDate(schedule.workDate, { day: '2-digit', month: 'short', year: 'numeric' }) : '...'}</span>
              <b>{schedule ? `${shiftRange(schedule.shiftStart, schedule.shiftEnd)} WIB` : '--:--–--:--'}</b>
            </div>
          </div>
          <WorkLocationPanel state={location.state} onRetry={location.check} />
          <div className="clock-buttons">
            <Button onClick={() => open('in')} disabled={!schedule || clockedIn || !located}><LogIn size={18} /> Clock In</Button>
            <Button variant="secondary" onClick={() => open('out')} disabled={!schedule || !clockedIn || clockedOut || !located}><LogOut size={18} /> Clock Out</Button>
          </div>
          {!located && !clockedOut && <p className="muted small clock-hint">Clocking in and out needs your location, so HR can see whether you work from home or the office.</p>}
          {clockedOut && <p className="done-note"><CheckCircle2 size={16} /> You're done for today. Thanks!</p>}
        </section>

        <div className="live-side">
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Today's attendance log</h2>
              {record?.workMinutes != null && <span className="muted small num">Total {fmtDuration(record.workMinutes)}</span>}
            </div>
            {!record ? (
              <p className="muted log-empty">No activity yet. Clock in to start your day.</p>
            ) : (
              <ul className="log">
                <li>
                  <AuthImage src={`/attendance/${record.id}/photo/in`} alt="clock-in photo" className="log-photo" onClick={() => setViewing('in')} />
                  <div className="log-body">
                    <b>Clock In</b>
                    <span className="muted">{record.clockInNote || 'No note'}</span>
                  </div>
                  <div className="log-meta">
                    <b>{fmtTime(record.clockInAt)}</b>
                    <Badge tone={record.status === 'LATE' ? 'red' : 'green'}>{record.status === 'LATE' ? 'Late' : 'On time'}</Badge>
                    <WorkModeBadge loc={record.clockInLocation} mode={record.workMode} showDistance={false} />
                  </div>
                </li>
                {record.clockOutAt && (
                  <li>
                    <AuthImage src={`/attendance/${record.id}/photo/out`} alt="clock-out photo" className="log-photo" onClick={() => setViewing('out')} />
                    <div className="log-body">
                      <b>Clock Out</b>
                      <span className="muted">{record.clockOutNote || 'No note'}</span>
                    </div>
                    <div className="log-meta">
                      <b>{fmtTime(record.clockOutAt)}</b>
                      <span className="muted small">Worked {fmtDuration(record.workMinutes)}</span>
                      <WorkModeBadge loc={record.clockOutLocation} showDistance={false} />
                    </div>
                  </li>
                )}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Recent 7 days</h2>
              <Link to="/my-attendance" className="link small">Full log <ArrowRight size={13} /></Link>
            </div>
            {pastDays.length === 0 ? (
              <p className="muted log-empty">No earlier logs in the last 7 days.</p>
            ) : (
              <ul className="recent-log">
                {pastDays.map((a) => (
                  <li key={a.id}>
                    <div className="recent-day">
                      <b>{fmtDate(a.workDate, { weekday: 'short', day: '2-digit', month: 'short' })}</b>
                      <span className="muted small num">{timeSpan(a.clockInAt, a.clockOutAt, a.workMinutes)}</span>
                    </div>
                    <div className="recent-badges">
                      <Badge tone={a.status === 'LATE' ? 'red' : 'green'}>{a.status === 'LATE' ? 'Late' : 'On time'}</Badge>
                      <WorkModeBadge loc={a.clockInLocation} mode={a.workMode} showDistance={false} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {kind && (
        <Modal title={kind === 'in' ? 'Clock In' : 'Clock Out'} onClose={close}
          footer={<><Button variant="ghost" onClick={close} disabled={busy}>Cancel</Button><Button onClick={submit} loading={busy} disabled={!photo}>{kind === 'in' ? 'Clock In' : early ? 'Clock out early' : 'Clock Out'}</Button></>}>
          <p className="muted modal-lead">
            {kind === 'in' ? 'Take a selfie as proof that you are at work. ' : 'Take a selfie to finish your day. Clocking out ends your attendance for today. '}
            The server records the time when you submit.
          </p>
          {early && <Alert tone="amber">Your shift ends at {schedule!.shiftEnd}. If you clock out now, HR will see a shorter work day.</Alert>}
          <WorkLocationPanel state={location.state} onRetry={location.check} />
          {submitError && <Alert>{submitError}</Alert>}
          <CameraCapture onChange={setPhoto} />
          <Field label="Note (optional)" hint={`${note.length}/${LIMITS.note.max}`}>{(id) => <Input id={id} maxLength={LIMITS.note.max} value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'in' ? 'e.g. Working from home, Bogor' : 'e.g. Finished sprint tasks'} />}</Field>
        </Modal>
      )}
      {viewing && record && (
        <Modal title={viewing === 'in' ? 'Clock-in photo' : 'Clock-out photo'} onClose={() => setViewing(null)}>
          <AuthImage src={`/attendance/${record.id}/photo/${viewing}`} alt="attendance photo" className="photo-large" />
        </Modal>
      )}
    </>
  );
}
