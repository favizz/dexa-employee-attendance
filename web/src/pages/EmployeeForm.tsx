import { FormEvent, useState } from 'react';
import { api } from '../api';
import { Alert, Button, Field, Input, Modal, Select } from '../components/ui';
import { EMPLOYMENT_LABEL, todayYmd } from '../format';
import type { Department, Employee, Role } from '../types';

interface Props { employee: Employee | null; departments: Department[]; selfId: number; onClose: () => void; onSaved: (e: Employee, created: boolean) => void }

type Errors = Partial<Record<string, string>>;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// One form for "Add employee" and "Edit employee". Creating also makes the person's login.
export function EmployeeForm({ employee, departments, selfId, onClose, onSaved }: Props) {
  const editing = !!employee;
  const isSelf = employee?.id === selfId;
  const [f, setF] = useState({
    fullName: employee?.fullName ?? '', email: employee?.email ?? '', phone: employee?.phone ?? '',
    departmentId: String(employee?.departmentId ?? departments[0]?.id ?? ''), jobPosition: employee?.jobPosition ?? '',
    employmentStatus: employee?.employmentStatus ?? 'PERMANENT', joinDate: employee?.joinDate ?? todayYmd(),
    role: (employee?.account?.role ?? 'EMPLOYEE') as Role, isActive: employee?.isActive ?? true, password: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    const e: Errors = {};
    if (f.fullName.trim().length < 2) e.fullName = 'Enter the full name';
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email';
    if (f.phone && !/^\+?[0-9 -]{6,20}$/.test(f.phone.trim())) e.phone = 'Digits, spaces and dashes only';
    if (!f.departmentId) e.departmentId = 'Choose a department';
    if (f.jobPosition.trim().length < 2) e.jobPosition = 'Enter the job position';
    if (!f.joinDate) e.joinDate = 'Choose the join date';
    if (!editing && f.password.length < 8) e.password = 'At least 8 characters';
    if (editing && f.password && f.password.length < 8) e.password = 'At least 8 characters';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true); setServerError(null);
    const body: Record<string, unknown> = {
      fullName: f.fullName.trim(), email: f.email.trim(), phone: f.phone.trim(), departmentId: Number(f.departmentId),
      jobPosition: f.jobPosition.trim(), employmentStatus: f.employmentStatus, joinDate: f.joinDate, role: f.role,
    };
    if (editing) { body.isActive = f.isActive; if (f.password) body.password = f.password; } else { body.password = f.password; if (!body.phone) delete body.phone; }
    try {
      const saved = await api<Employee>(editing ? `/employees/${employee!.id}` : '/employees', { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      onSaved(saved, !editing);
    } catch (e) { setServerError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <Modal wide title={editing ? `Edit ${employee!.fullName}` : 'Add employee'} onClose={() => !busy && onClose()}
      footer={<><Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" form="employee-form" loading={busy}>{editing ? 'Save changes' : 'Add employee'}</Button></>}>
      <form id="employee-form" onSubmit={submit} noValidate>
        {serverError && <Alert>{serverError}</Alert>}
        <h4 className="form-section">Personal data</h4>
        <div className="form-grid">
          <Field label="Full name" error={errors.fullName}>{(id) => <Input id={id} value={f.fullName} onChange={set('fullName')} />}</Field>
          <Field label="Email (used to sign in)" error={errors.email}>{(id) => <Input id={id} type="email" value={f.email} onChange={set('email')} />}</Field>
          <Field label="Phone" error={errors.phone}>{(id) => <Input id={id} value={f.phone} onChange={set('phone')} placeholder="0812..." />}</Field>
        </div>
        <h4 className="form-section">Employment data</h4>
        <div className="form-grid">
          {editing && <Field label="Employee ID">{(id) => <Input id={id} value={employee!.employeeCode} disabled />}</Field>}
          <Field label="Department" error={errors.departmentId}>{(id) => (
            <Select id={id} value={f.departmentId} onChange={set('departmentId')}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
          )}</Field>
          <Field label="Job position" error={errors.jobPosition}>{(id) => <Input id={id} value={f.jobPosition} onChange={set('jobPosition')} />}</Field>
          <Field label="Employment status">{(id) => (
            <Select id={id} value={f.employmentStatus} onChange={set('employmentStatus')}>{Object.entries(EMPLOYMENT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          )}</Field>
          <Field label="Join date" error={errors.joinDate}>{(id) => <Input id={id} type="date" value={f.joinDate} onChange={set('joinDate')} />}</Field>
        </div>
        <h4 className="form-section">Account</h4>
        <div className="form-grid">
          <Field label="Access" hint={isSelf ? 'You cannot remove your own HR access' : undefined}>{(id) => (
            <Select id={id} value={f.role} onChange={set('role')} disabled={isSelf}><option value="EMPLOYEE">Employee</option><option value="HR_ADMIN">HR admin</option></Select>
          )}</Field>
          <Field label={editing ? 'Reset password (optional)' : 'Initial password'} error={errors.password} hint={editing ? 'Leave empty to keep the current password' : 'Share it with the employee; at least 8 characters'}>
            {(id) => <Input id={id} type="password" autoComplete="new-password" value={f.password} onChange={set('password')} />}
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
