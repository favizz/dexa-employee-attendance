import { randomBytes } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, Repository } from 'typeorm';
import { EmploymentStatus, isUniqueViolation, Place, rpcError } from '@app/common';
import { Department, Employee, Office } from './entities';

export interface ListQuery { search?: string; departmentId?: number; status?: 'active' | 'inactive'; page?: number; limit?: number }
export interface EmployeeInput {
  fullName: string; email: string; phone?: string | null; departmentId: number; jobPosition: string;
  employmentStatus: EmploymentStatus; joinDate: string; isActive?: boolean;
  homeLabel?: string | null; homeLatitude?: number | null; homeLongitude?: number | null; homeRadiusM?: number;
}

// Home coordinates are personal data: they leave this service only for HR's edit form (withHome).
const view = (e: Employee, withHome = false) => ({
  id: e.id, employeeCode: e.employeeCode, fullName: e.fullName, email: e.email, phone: e.phone,
  departmentId: e.departmentId, departmentName: e.department?.name ?? null, jobPosition: e.jobPosition,
  employmentStatus: e.employmentStatus, joinDate: e.joinDate, isActive: e.isActive, createdAt: e.createdAt, updatedAt: e.updatedAt,
  homeLabel: e.homeLabel, homeRadiusM: e.homeRadiusM, hasHomeLocation: e.homeLatitude !== null && e.homeLongitude !== null,
  ...(withHome ? { homeLatitude: e.homeLatitude, homeLongitude: e.homeLongitude } : {}),
});

@Injectable()
export class EmployeeService {
  constructor(
    @InjectRepository(Employee) private readonly employees: Repository<Employee>,
    @InjectRepository(Department) private readonly departments: Repository<Department>,
    @InjectRepository(Office) private readonly offices: Repository<Office>,
    private readonly dataSource: DataSource,
  ) {}

  async list(q: ListQuery) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 10));
    const qb = this.employees.createQueryBuilder('e').leftJoinAndSelect('e.department', 'd');
    if (q.search?.trim()) {
      // LOWER() on both sides: MySQL compares case-insensitively by default, PostgreSQL does not.
      const s = `%${q.search.trim().toLowerCase()}%`;
      const cols = ['e.full_name', 'e.employee_code', 'e.email', 'e.job_position'];
      qb.andWhere(new Brackets((w) => cols.forEach((c) => w.orWhere(`LOWER(${c}) LIKE :s`, { s }))));
    }
    if (q.departmentId) qb.andWhere('e.department_id = :dep', { dep: Number(q.departmentId) });
    if (q.status) qb.andWhere('e.is_active = :act', { act: q.status === 'active' });
    const [rows, total] = await qb.orderBy('e.fullName', 'ASC').skip((page - 1) * limit).take(limit).getManyAndCount();
    return { data: rows.map((e) => view(e)), total, page, limit };
  }

  async get(id: number, withHome = false) {
    const e = await this.employees.findOne({ where: { id } });
    if (!e) throw rpcError(HttpStatus.NOT_FOUND, 'Employee not found');
    return view(e, withHome);
  }

  /** The places a clock-in is checked against: this employee's home (if set) and every office. */
  async workPlaces(employeeId: number): Promise<Place[]> {
    const [e, offices] = await Promise.all([this.employees.findOne({ where: { id: employeeId } }), this.offices.find({ order: { id: 'ASC' } })]);
    const places: Place[] = offices.map((o) => ({ kind: 'OFFICE', name: o.name, latitude: o.latitude, longitude: o.longitude, radiusM: o.radiusM }));
    if (e?.homeLatitude != null && e.homeLongitude != null) {
      places.unshift({ kind: 'HOME', name: 'Home', latitude: e.homeLatitude, longitude: e.homeLongitude, radiusM: e.homeRadiusM });
    }
    return places;
  }

  async getMany(ids: number[]) {
    if (!ids?.length) return [];
    return (await this.employees.find({ where: { id: In(ids) } })).map((e) => view(e));
  }

  private async assertDepartment(id: number) {
    if (!(await this.departments.exist({ where: { id } }))) throw rpcError(HttpStatus.BAD_REQUEST, 'Department does not exist');
  }

  async create(input: EmployeeInput) {
    await this.assertDepartment(input.departmentId);
    const email = input.email.trim().toLowerCase();
    if (await this.employees.exist({ where: { email } })) throw rpcError(HttpStatus.CONFLICT, 'An employee with this email already exists');
    try {
      // Insert, then derive the code from the new id inside one transaction, so codes are sequential and unique.
      const saved = await this.dataSource.transaction(async (m) => {
        const tmp = await m.save(Employee, m.create(Employee, {
          ...input, email, phone: input.phone || null, isActive: input.isActive ?? true, employeeCode: `TMP-${randomBytes(6).toString('hex')}`,
        }));
        tmp.employeeCode = `DXA-${String(tmp.id).padStart(4, '0')}`;
        await m.update(Employee, tmp.id, { employeeCode: tmp.employeeCode });
        return tmp.id;
      });
      return this.get(saved, true);
    } catch (e) {
      if (isUniqueViolation(e)) throw rpcError(HttpStatus.CONFLICT, 'An employee with this email already exists');
      throw e;
    }
  }

  async update(id: number, input: Partial<EmployeeInput>) {
    const e = await this.employees.findOne({ where: { id } });
    if (!e) throw rpcError(HttpStatus.NOT_FOUND, 'Employee not found');
    if (input.departmentId !== undefined) await this.assertDepartment(input.departmentId);
    const patch: Partial<Employee> = {};
    for (const k of ['fullName', 'jobPosition', 'employmentStatus', 'joinDate', 'departmentId', 'isActive', 'homeLabel', 'homeLatitude', 'homeLongitude', 'homeRadiusM'] as const) {
      if (input[k] !== undefined) (patch as any)[k] = input[k];
    }
    if (input.phone !== undefined) patch.phone = input.phone || null;
    if (input.email !== undefined) {
      patch.email = input.email.trim().toLowerCase();
      const taken = await this.employees.findOne({ where: { email: patch.email } });
      if (taken && taken.id !== id) throw rpcError(HttpStatus.CONFLICT, 'An employee with this email already exists');
    }
    try { await this.employees.update(id, patch); }
    catch (err) { if (isUniqueViolation(err)) throw rpcError(HttpStatus.CONFLICT, 'An employee with this email already exists'); throw err; }
    return this.get(id, true);
  }

  // Hard delete is only used to undo a failed create. HR deactivates employees instead, which keeps attendance history meaningful.
  async remove(id: number) {
    await this.employees.delete(id);
    return { deleted: true };
  }

  async stats() {
    const [total, active] = await Promise.all([this.employees.count(), this.employees.count({ where: { isActive: true } })]);
    return { total, active, inactive: total - active };
  }

  departmentsList() {
    return this.departments.find({ order: { name: 'ASC' } }).then((d) => d.map(({ id, name }) => ({ id, name })));
  }
}
