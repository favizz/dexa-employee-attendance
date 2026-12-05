import { FormEvent, useMemo, useState } from 'react';
import { api } from '../api';
import { useConfirm } from '../components/Confirm';
import { Alert, Button, Field, Input, Modal, Select } from '../components/ui';
import { EMPLOYMENT_LABEL, todayYmd } from '../format';
import { HOME_AREAS, RADIUS_OPTIONS } from '../areas';
import { LIMITS, maxJoinDate } from '../limits';
import { FormErrors, validateEmployee } from '../validation';
import type { Department, Employee, Role } from '../types';

interface Props { employee: Employee | null; departments: Department[]; selfId: number; onClose: () => void; onSaved: (e: Employee, created: boolean) => void }


// One form for "Add employee" and "Edit employee". Creating also makes the person's login.
export function EmployeeForm({ employee, departments, selfId, onClose, onSaved }: Props) {
  const editing = !!employee;
  const isSelf = employee?.id === selfId;
  const [f, setF] = useState({
    fullName: employee?.fullName ?? '', email: employee?.email ?? '', phone: employee?.phone ?? '',
    departmentId: String(employee?.departmentId ?? departments[0]?.id ?? ''), jobPosition: employee?.jobPosition ?? '',
    employmentStatus: employee?.employmentStatus ?? 'PERMANENT', joinDate: employee?.joinDate ?? todayYmd(),
    role: (employee?.account?.role ?? 'EMPLOYEE') as Role, isActive: employee?.isActive ?? true, password: '',
    homeLabel: employee?.homeLabel ?? '', homeLatitude: employee?.homeLatitude?.toString() ?? '', homeLongitude: employee?.homeLongitude?.toString() ?? '',
    homeRadiusM: String(employee?.homeRadiusM ?? LIMITS.homeRadiusM.default),
  });
  const confirm = useConfirm();
  const initial = useMemo(() => JSON.stringify(f), []); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(f) !== initial;
  // Closing with unsaved edits asks first (Nielsen #3, #5); an untouched form closes at once.
  const requestClose = async () => {
    if (busy) return;
    if (!dirty || await confirm({ title: 'Discard changes?', body: 'Your changes to this employee have not been saved.', confirm: 'Discard changes', cancel: 'Keep editing', danger: true })) onClose();
  };
  const presetOf = (label: string) => HOME_AREAS.find((a) => a.label === label);
  const [area, setArea] = useState(f.homeLabel ? (presetOf(f.homeLabel) ? f.homeLabel : 'custom') : '');
  const pickArea = (value: string) => {
    setArea(value);
    const a = presetOf(value);
    const next = a ? { ...f, homeLabel: a.label, homeLatitude: String(a.latitude), homeLongitude: String(a.longitude) }
      : { ...f, homeLabel: value === 'custom' && presetOf(f.homeLabel) ? '' : f.homeLabel };
    setF(next);
    if (tried) setErrors(validateEmployee(next, { editing }));
  };
  const [errors, setErrors] = useState<FormErrors>({});
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => {
    const next = { ...f, [k]: e.target.value };
    setF(next);
    if (tried) setErrors(validateEmployee(next, { editing })); // after the first submit, errors update as you type
  };

  const validate = () => {
    const e = validateEmployee(f, { editing });
    setErrors(e); setTried(true);
    return !Object.keys(e).length;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    if (editing && employee!.isActive && !f.isActive && !(await confirm({
      title: `Deactivate ${employee!.fullName}?`,
      body: <>They will not be able to sign in or clock in. Their attendance history is kept, and you can activate them again later.</>,
      confirm: 'Deactivate', danger: true,
    }))) return;
    setBusy(true); setServerError(null);
    const body: Record<string, unknown> = {
      fullName: f.fullName.trim(), email: f.email.trim(), phone: f.phone.trim(), departmentId: Number(f.departmentId),
      jobPosition: f.jobPosition.trim(), employmentStatus: f.employmentStatus, joinDate: f.joinDate, role: f.role,
      homeLabel: f.homeLabel.trim(), homeLatitude: Number(f.homeLatitude), homeLongitude: Number(f.homeLongitude), homeRadiusM: Number(f.homeRadiusM),
    };
    if (editing) { body.isActive = f.isActive; if (f.password) body.password = f.password; } else { body.password = f.password; if (!body.phone) delete body.phone; }
    try {
      const saved = await api<Employee>(editing ? `/employees/${employee!.id}` : '/employees', { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      onSaved(saved, !editing);
    } catch (e) { setServerError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <Modal wide title={editing ? `Edit ${employee!.fullName}` : 'Add employee'} onClose={requestClose}
      footer={<><Button variant="ghost" onClick={requestClose} disabled={busy}>Cancel</Button><Button type="submit" form="employee-form" loading={busy}>{editing ? 'Save changes' : 'Add employee'}</Button></>}>
      <form id="employee-form" onSubmit={submit} noValidate>
        {serverError && <Alert>{serverError}</Alert>}
        <h4 className="form-section">Personal data</h4>
        <div className="form-grid">
          <Field label="Full name" error={errors.fullName}>{(id) => <Input id={id} value={f.fullName} onChange={set('fullName')} maxLength={LIMITS.fullName.max} autoComplete="name" />}</Field>
          <Field label="Email (used to sign in)" error={errors.email}>{(id) => <Input id={id} type="email" value={f.email} onChange={set('email')} maxLength={LIMITS.email.max} autoComplete="email" />}</Field>
          <Field label="Phone (optional)" error={errors.phone}>{(id) => <Input id={id} type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} maxLength={LIMITS.phone.maxLength} placeholder="0812-3456-7890" />}</Field>
        </div>
        <h4 className="form-section">Employment data</h4>
        <div className="form-grid">
          {editing && <Field label="Employee ID">{(id) => <Input id={id} value={employee!.employeeCode} disabled />}</Field>}
          <Field label="Department" error={errors.departmentId}>{(id) => (
            <Select id={id} value={f.departmentId} onChange={set('departmentId')}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
          )}</Field>
          <Field label="Job position" error={errors.jobPosition}>{(id) => <Input id={id} value={f.jobPosition} onChange={set('jobPosition')} maxLength={LIMITS.jobPosition.max} />}</Field>
          <Field label="Employment status">{(id) => (
            <Select id={id} value={f.employmentStatus} onChange={set('employmentStatus')}>{Object.entries(EMPLOYMENT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          )}</Field>
          <Field label="Join date" error={errors.joinDate}>{(id) => <Input id={id} type="date" value={f.joinDate} onChange={set('joinDate')} min={LIMITS.joinDate.min} max={maxJoinDate()} />}</Field>
        </div>
        <h4 className="form-section">Work location</h4>
        <p className="form-note">Used to check Work From Home when this person clocks in. Only HR sees these coordinates; the employee and the reports see only the area and the distance.</p>
        <div className="form-grid">
          <Field label="Home area" error={errors.homeLabel}>{(id) => (
            <Select id={id} value={area} onChange={(e) => pickArea(e.target.value)}>
              <option value="" disabled>Choose an area</option>
              {HOME_AREAS.map((a) => <option key={a.label} value={a.label}>{a.label}</option>)}
              <option value="custom">Other: enter coordinates</option>
            </Select>
          )}</Field>
          {area === 'custom' && <Field label="Area name" error={errors.homeLabel}>{(id) => <Input id={id} value={f.homeLabel} onChange={set('homeLabel')} maxLength={100} placeholder="e.g. Ciputat, Tangerang Selatan" />}</Field>}
          <Field label="Latitude" error={errors.homeLatitude} hint={area !== 'custom' ? 'Filled in from the area' : undefined}>{(id) => (
            <Input id={id} inputMode="decimal" value={f.homeLatitude} onChange={set('homeLatitude')} readOnly={area !== 'custom'} placeholder="-6.2345" />
          )}</Field>
          <Field label="Longitude" error={errors.homeLongitude}>{(id) => (
            <Input id={id} inputMode="decimal" value={f.homeLongitude} onChange={set('homeLongitude')} readOnly={area !== 'custom'} placeholder="106.8456" />
          )}</Field>
          <Field label="Counts as home within" error={errors.homeRadiusM}>{(id) => (
            <Select id={id} value={f.homeRadiusM} onChange={set('homeRadiusM')}>{RADIUS_OPTIONS.map((r) => <option key={r} value={r}>{r} m</option>)}</Select>
          )}</Field>
        </div>
        <h4 className="form-section">Account</h4>
        <div className="form-grid">
          <Field label="Access" hint={isSelf ? 'You cannot remove your own HR access' : undefined}>{(id) => (
            <Select id={id} value={f.role} onChange={set('role')} disabled={isSelf}><option value="EMPLOYEE">Employee</option><option value="HR_ADMIN">HR admin</option></Select>
          )}</Field>
          <Field label={editing ? 'Reset password (optional)' : 'Initial password'} error={errors.password} hint={editing ? 'Leave empty to keep the current password' : `Share it with the employee; ${LIMITS.password.min}-${LIMITS.password.max} characters`}>
            {(id) => <Input id={id} type="password" autoComplete="new-password" value={f.password} onChange={set('password')} maxLength={LIMITS.password.max} />}
          </Field>
          {editing && (
            <Field label="Status" hint={isSelf ? 'You cannot deactivate yourself' : 'Inactive employees cannot sign in'}>{(id) => (
              <Select id={id} value={f.isActive ? '1' : '0'} onChange={(e) => setF({ ...f, isActive: e.target.value === '1' })} disabled={isSelf}><option value="1">Active</option><option value="0">Inactive</option></Select>
            )}</Field>
          )}
        </div>
      </form>
    </Modal>
  );
}
