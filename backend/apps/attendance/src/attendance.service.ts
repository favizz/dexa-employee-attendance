import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, In, Repository } from 'typeorm';
import { AttendanceStatus, hhmmToMinutes, isUniqueViolation, localDate, localMinutes, rpcError } from '@app/common';
import { Attendance, AttendancePhoto, PhotoKind } from './attendance.entity';
import { PhotoInput, validatePhoto } from './photo';

export interface ClockInput { employeeId: number; photo: PhotoInput; note?: string }
export interface ListInput { from?: string; to?: string; employeeIds?: number[]; status?: AttendanceStatus; page?: number; limit?: number }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const view = (a: Attendance) => ({
  id: a.id, employeeId: a.employeeId, workDate: a.workDate, status: a.status,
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

  async today(employeeId: number) {
    const at = this.now();
    const record = await this.repo.findOne({ where: { employeeId, workDate: localDate(at, this.timezone) } });
    return { schedule: this.schedule(at), record: record ? view(record) : null };
  }

  async clockIn({ employeeId, photo, note }: ClockInput) {
    const at = this.now();
    const workDate = localDate(at, this.timezone);
    if (await this.repo.exist({ where: { employeeId, workDate } })) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked in today');
    const image = validatePhoto(photo);
    try {
      // The record and its photo are saved together or not at all.
      const saved = await this.dataSource.transaction(async (m) => {
        const record = await m.save(Attendance, m.create(Attendance, {
          employeeId, workDate, clockInAt: at, clockInNote: note?.trim() || null, status: this.statusFor(at),
        }));
        await m.insert(AttendancePhoto, this.photoRow(record.id, 'IN', image));
        return record;
      });
      return view(saved);
    } catch (e) {
      // Two clock-ins racing: the unique key (employee, day) lets only one through.
      if (isUniqueViolation(e)) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked in today');
      throw e;
    }
  }

  private photoRow(attendanceId: number, kind: PhotoKind, image: { mimeType: string; bytes: Buffer }) {
    return { attendanceId, kind, mimeType: image.mimeType, sizeBytes: image.bytes.length, data: image.bytes };
  }

  async clockOut({ employeeId, photo, note }: ClockInput) {
    const at = this.now();
    const workDate = localDate(at, this.timezone);
    const record = await this.repo.findOne({ where: { employeeId, workDate } });
    if (!record) throw rpcError(HttpStatus.BAD_REQUEST, 'Clock in first before clocking out');
    if (record.clockOutAt) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked out today');
    const image = validatePhoto(photo);
    const done = await this.dataSource.transaction(async (m) => {
      // Conditional update: if two clock-outs race, only one sets the time; the other rolls back.
      const res = await m.createQueryBuilder().update(Attendance)
        .set({ clockOutAt: at, clockOutNote: note?.trim() || null })
        .where('id = :id AND clock_out_at IS NULL', { id: record.id }).execute();
      if (!res.affected) return false;
      await m.insert(AttendancePhoto, this.photoRow(record.id, 'OUT', image));
      return true;
    });
    if (!done) throw rpcError(HttpStatus.CONFLICT, 'You have already clocked out today');
    return view(await this.repo.findOneOrFail({ where: { id: record.id } }));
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
    return { from: start, to: end, data: rows.map(view) };
  }

  async list(q: ListInput) {
    const { start, end } = this.range(q.from, q.to);
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    if (q.employeeIds && !q.employeeIds.length) return { from: start, to: end, data: [], total: 0, page, limit };
    const where: Record<string, unknown> = { workDate: Between(start, end) };
    if (q.employeeIds) where.employeeId = In(q.employeeIds);
    if (q.status) where.status = q.status;
    const [rows, total] = await this.repo.findAndCount({ where, order: { workDate: 'DESC', clockInAt: 'DESC' }, skip: (page - 1) * limit, take: limit });
    return { from: start, to: end, data: rows.map(view), total, page, limit };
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
    const rows = await this.repo.find({ where: { workDate: day }, select: { status: true, clockOutAt: true, employeeId: true } });
    return {
      date: day,
      present: rows.length,
      onTime: rows.filter((r) => r.status === AttendanceStatus.ON_TIME).length,
      late: rows.filter((r) => r.status === AttendanceStatus.LATE).length,
      clockedOut: rows.filter((r) => r.clockOutAt).length,
      presentEmployeeIds: rows.map((r) => r.employeeId),
    };
  }
}
