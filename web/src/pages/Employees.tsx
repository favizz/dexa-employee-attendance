import { useCallback, useEffect, useState, useRef } from 'react';
import { Plus, Search, Users } from 'lucide-react';
import { api, qs } from '../api';
import { LIMITS } from '../limits';
import { useAuth } from '../auth';
import { Column, DataTable } from '../components/DataTable';
import { useSlashFocus } from '../components/DateRange';
import { useToast } from '../components/Toast';
import { Alert, Avatar, Badge, Button, EmptyState, Input, PageHeader, Select } from '../components/ui';
import { EMPLOYMENT_LABEL, fmtDate, plural } from '../format';
import type { Department, Employee, Paged } from '../types';
import { EmployeeForm } from './EmployeeForm';

const LIMIT = 10;

export function Employees() {
  const { user } = useAuth();
  const toast = useToast();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  useSlashFocus(searchRef);
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<Employee> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Employee | 'new' | null>(null);

  useEffect(() => { api<Department[]>('/departments').then(setDepartments).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(() => { setQ(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);

  const load = useCallback(() => {
    setLoading(true);
    api<Paged<Employee>>(`/employees${qs({ search: q, departmentId, status, page, limit: LIMIT })}`)
      .then((r) => { setData(r); setError(null); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, departmentId, status, page]);
  useEffect(load, [load]);

  const openEdit = async (e: Employee) => {
    try { setEditing(await api<Employee>(`/employees/${e.id}`)); } catch (err) { toast('error', (err as Error).message); }
  };

  const columns: Column<Employee>[] = [
    { key: 'name', header: 'Employee name', render: (e) => <div className="person"><Avatar name={e.fullName} size={32} /><div><b>{e.fullName}</b><span className="muted small">{e.email}</span></div></div> },
    { key: 'code', header: 'Employee ID', render: (e) => e.employeeCode },
    { key: 'dept', header: 'Organization', render: (e) => e.departmentName },
    { key: 'pos', header: 'Job position', render: (e) => e.jobPosition },
    { key: 'type', header: 'Employment status', phone: 'hide', render: (e) => EMPLOYMENT_LABEL[e.employmentStatus] },
    { key: 'join', header: 'Join date', phone: 'hide', render: (e) => fmtDate(e.joinDate, { day: '2-digit', month: 'short', year: 'numeric' }) },
    { key: 'st', header: 'Status', phone: 'badge', render: (e) => <Badge tone={e.isActive ? 'green' : 'gray'}>{e.isActive ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <>
      <PageHeader title="Employee Directory" subtitle={data ? plural(data.total, 'employee') : undefined}
        actions={<Button onClick={() => setEditing('new')} disabled={!departments.length}><Plus size={16} /> Add employee</Button>} />
      <div className="toolbar card">
        <div className="toolbar-row">
          <div className="search"><Search size={16} /><Input ref={searchRef} placeholder="Search name, ID, email or position (press /)" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={LIMITS.search.max} aria-label="Search employees" /></div>
          <Select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }} aria-label="Organization">
            <option value="">All organizations</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="active">Active</option><option value="inactive">Inactive</option><option value="">All status</option>
          </Select>
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      <DataTable columns={columns} rows={data?.data ?? []} rowKey={(e) => e.id} loading={loading} onRowClick={openEdit}
        page={page} limit={LIMIT} total={data?.total} onPage={setPage}
        empty={<EmptyState icon={<Users size={28} />} title="No employees found" text="Try another search or filter." />} />
      {editing && (
        <EmployeeForm employee={editing === 'new' ? null : editing} departments={departments} selfId={user!.employeeId}
          onClose={() => setEditing(null)}
          onSaved={(e, created) => { setEditing(null); toast('success', created ? `${e.fullName} added as ${e.employeeCode}` : `${e.fullName} updated`); load(); }} />
      )}
    </>
  );
}
