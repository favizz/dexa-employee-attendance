import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, In, Repository } from 'typeorm';
import {
  AttendanceStatus, classifyLocation, Fix, hhmmToMinutes, isUniqueViolation, localDate, localMinutes, LocationResult, Place, roundCoord, rpcError, WorkMode,
} from '@app/common';
import { Attendance, AttendanceLocation, AttendancePhoto, PhotoKind } from './attendance.entity';
import { PhotoInput, validatePhoto } from './photo';

/** fix: where the device was; places: the employee's home and the offices (from employee-service, via the gateway). */
export interface ClockInput { employeeId: number; photo: PhotoInput; note?: string; fix: Fix; places: Place[] }
export interface ListInput { from?: string; to?: string; employeeIds?: number[]; status?: AttendanceStatus; workMode?: WorkMode; page?: number; limit?: number }
type LocationView = Pick<LocationResult, 'mode' | 'place' | 'distanceM' | 'accuracyM'>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const locationView = (l?: AttendanceLocation): LocationView | null => (l ? { mode: l.mode, place: l.place, distanceM: l.distanceM, accuracyM: l.accuracyM } : null);

// Coordinates never leave the service: a view carries the work mode, the matched place and the distance only.
export const view = (a: Attendance, locations: AttendanceLocation[] = []) => ({
  id: a.id, employeeId: a.employeeId, workDate: a.workDate, status: a.status, workMode: a.workMode,
  clockInLocation: locationView(locations.find((l) => l.attendanceId === a.id && l.kind === 'IN')),
  clockOutLocation: locationView(locations.find((l) => l.attendanceId === a.id && l.kind === 'OUT')),
  // A clock-in always has a photo, and so does a clock-out: both are saved in the same transaction as the time.
  clockInAt: a.clockInAt, clockInNote: a.clockInNote, hasClockInPhoto: true,
  clockOutAt: a.clockOutAt, clockOutNote: a.clockOutNote, hasClockOutPhoto: !!a.clockOutAt,
  workMinutes: a.clockOutAt ? Math.max(0, Math.round((new Date(a.clockOutAt).getTime() - new Date(a.clockInAt).getTime()) / 60000)) : null,
});

@Injectable()
export class AttendanceService {
  readonly timezone: string;
  readonly shiftStart: string;
  readonly shiftEnd: string;

  constructor(
    @InjectRepository(Attendance) private readonly repo: Repository<Attendance>,
    @InjectRepository(AttendancePhoto) private readonly photos: Repository<AttendancePhoto>,
    @InjectRepository(AttendanceLocation) private readonly locations: Repository<AttendanceLocation>,
    private readonly dataSource: DataSource,
    config: ConfigService,
  ) {
    this.timezone = config.get<string>('APP_TIMEZONE', 'Asia/Jakarta');
    this.shiftStart = config.get<string>('SHIFT_START', '09:00');
    this.shiftEnd = config.get<string>('SHIFT_END', '18:00');
  }

  /** The server clock is the only source of attendance time; the client never sends a timestamp. */
  now() { return new Date(); }

  statusFor(at: Date): AttendanceStatus {
    return localMinutes(at, this.timezone) > hhmmToMinutes(this.shiftStart) ? AttendanceStatus.LATE : AttendanceStatus.ON_TIME;
  }

  private schedule(at: Date) {
    return { workDate: localDate(at, this.timezone), shiftStart: this.shiftStart, shiftEnd: this.shiftEnd, timezone: this.timezone, serverTime: at };
  }

  /** Views for several records, with their locations loaded in one query. */
  private async views(rows: Attendance[]) {
    const locations = rows.length ? await this.locations.find({ where: { attendanceId: In(rows.map((r) => r.id)) } }) : [];
    return rows.map((r) => view(r, locations));
  }
  private async one(row: Attendance) { return (await this.views([row]))[0]; }

  private locate(fix: Fix | undefined, places: Place[] | undefined): { result: LocationResult; fix: Fix } {
    const ok = fix && [fix.latitude, fix.longitude, fix.accuracyM].every((n) => typeof n === 'number' && Number.isFinite(n));
    if (!ok) throw rpcError(HttpStatus.BAD_REQUEST, 'Your location is required to clock in or out');
    return { result: classifyLocation(fix!, places ?? []), fix: fix! };
  }

  private locationRow(attendanceId: number, kind: PhotoKind, { result, fix }: { result: LocationResult; fix: Fix }) {
    return {
      attendanceId, kind, latitude: roundCoord(fix.latitude), longitude: roundCoord(fix.longitude),
      accuracyM: result.accuracyM, mode: result.mode, place: result.place, distanceM: result.distanceM,
    };
  }

  async today(employeeId: number) {
    const at = this.now();
    const record = await this.repo.findOne({ where: { employeeId, workDate: localDate(at, this.timezone) } });
    return { schedule: this.schedule(at), record: record ? await this.one(record) : null };
  }

  async clockIn({ employeeId, photo, note, fix, places }: ClockInput) {
    const at = this.now();
    const workDate = localDate(at, this.timezone);
    if (await this.repo.exist({ where: { employeeId, workDate } })) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked in today');
    const image = validatePhoto(photo);
    const where = this.locate(fix, places);
    try {
      // The record, its photo and its location are saved together or not at all.
      const saved = await this.dataSource.transaction(async (m) => {
        const record = await m.save(Attendance, m.create(Attendance, {
          employeeId, workDate, clockInAt: at, clockInNote: note?.trim() || null, status: this.statusFor(at), workMode: where.result.mode,
        }));
        await m.insert(AttendancePhoto, this.photoRow(record.id, 'IN', image));
        await m.insert(AttendanceLocation, this.locationRow(record.id, 'IN', where));
        return record;
      });
      return this.one(saved);
    } catch (e) {
      // Two clock-ins racing: the unique key (employee, day) lets only one through.
      if (isUniqueViolation(e)) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked in today');
      throw e;
    }
  }

  private photoRow(attendanceId: number, kind: PhotoKind, image: { mimeType: string; bytes: Buffer }) {
    return { attendanceId, kind, mimeType: image.mimeType, sizeBytes: image.bytes.length, data: image.bytes };
  }

  async clockOut({ employeeId, photo, note, fix, places }: ClockInput) {
    const at = this.now();
    const workDate = localDate(at, this.timezone);
    const record = await this.repo.findOne({ where: { employeeId, workDate } });
    if (!record) throw rpcError(HttpStatus.BAD_REQUEST, 'Clock in first before clocking out');
    if (record.clockOutAt) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked out today');
    const image = validatePhoto(photo);
    const where = this.locate(fix, places);
    const done = await this.dataSource.transaction(async (m) => {
      // Conditional update: if two clock-outs race, only one sets the time; the other rolls back.
      const res = await m.createQueryBuilder().update(Attendance)
        .set({ clockOutAt: at, clockOutNote: note?.trim() || null })
        .where('id = :id AND clock_out_at IS NULL', { id: record.id }).execute();
      if (!res.affected) return false;
      await m.insert(AttendancePhoto, this.photoRow(record.id, 'OUT', image));
      await m.insert(AttendanceLocation, this.locationRow(record.id, 'OUT', where));
      return true;
    });
    if (!done) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked out today');
    return this.one(await this.repo.findOneOrFail({ where: { id: record.id } }));
  }

  private range(from?: string, to?: string) {
    const today = localDate(this.now(), this.timezone);
    const end = to && DATE_RE.test(to) ? to : today;
    const start = from && DATE_RE.test(from) ? from : localDate(new Date(new Date(`${end}T00:00:00Z`).getTime() - 29 * 86400000), 'UTC');
    if (start > end) throw rpcError(HttpStatus.BAD_REQUEST, '"from" must be on or before "to"');
    return { start, end };
  }

  async history(employeeId: number, from?: string, to?: string) {
    const { start, end } = this.range(from, to);
    const rows = await this.repo.find({ where: { employeeId, workDate: Between(start, end) }, order: { workDate: 'DESC' } });
    return { from: start, to: end, data: await this.views(rows) };
  }

  async list(q: ListInput) {
    const { start, end } = this.range(q.from, q.to);
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    if (q.employeeIds && !q.employeeIds.length) return { from: start, to: end, data: [], total: 0, page, limit };
    const where: Record<string, unknown> = { workDate: Between(start, end) };
    if (q.employeeIds) where.employeeId = In(q.employeeIds);
    if (q.status) where.status = q.status;
    if (q.workMode) where.workMode = q.workMode;
    const [rows, total] = await this.repo.findAndCount({ where, order: { workDate: 'DESC', clockInAt: 'DESC' }, skip: (page - 1) * limit, take: limit });
    return { from: start, to: end, data: await this.views(rows), total, page, limit };
  }

  async photo(id: number, kind: 'in' | 'out') {
    const a = await this.repo.findOne({ where: { id } });
    if (!a) throw rpcError(HttpStatus.NOT_FOUND, 'Attendance not found');
    const p = await this.photos.createQueryBuilder('p').addSelect('p.data')
      .where('p.attendance_id = :id AND p.kind = :kind', { id, kind: kind === 'out' ? 'OUT' : 'IN' }).getOne();
    if (!p) throw rpcError(HttpStatus.NOT_FOUND, 'No photo for this attendance');
    return { employeeId: a.employeeId, mimeType: p.mimeType, base64: Buffer.from(p.data).toString('base64') };
  }

  async summary(date?: string) {
    const day = date && DATE_RE.test(date) ? date : localDate(this.now(), this.timezone);
    const rows = await this.repo.find({ where: { workDate: day }, select: { status: true, clockOutAt: true, employeeId: true, workMode: true } });
    const mode = (m: WorkMode) => rows.filter((r) => r.workMode === m).length;
    return {
      date: day,
      present: rows.length,
      onTime: rows.filter((r) => r.status === AttendanceStatus.ON_TIME).length,
      late: rows.filter((r) => r.status === AttendanceStatus.LATE).length,
      clockedOut: rows.filter((r) => r.clockOutAt).length,
      byMode: { wfh: mode('WFH'), wfo: mode('WFO'), outside: mode('OUTSIDE'), unverified: mode('UNVERIFIED') },
      presentEmployeeIds: rows.map((r) => r.employeeId),
    };
  }
}
