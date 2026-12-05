import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, Param, ParseIntPipe, ParseEnumPipe, Post, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { ATTENDANCE, AuthUser, classifyLocation, EMPLOYEE, LIMITS, Place, Role } from '@app/common';
import { Services } from './clients';
import { ClockDto, DateRangeQuery, ListAttendanceQuery, LocationDto } from './dto';
import { CurrentUser, Roles } from './security';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const upload = FileInterceptor('photo', { storage: memoryStorage(), limits: { fileSize: LIMITS.photoBytes, files: 1 } });

enum PhotoKind { IN = 'in', OUT = 'out' }

@Controller()
export class AttendanceController {
  constructor(private readonly svc: Services) {}

  private photoPayload(file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('A photo is required as proof that you are working');
    if (!PHOTO_TYPES.includes(file.mimetype)) throw new BadRequestException('Photo must be a JPEG, PNG or WebP image');
    return { base64: file.buffer.toString('base64'), mimeType: file.mimetype };
  }

  private places(employeeId: number) { return this.svc.employee<Place[]>(EMPLOYEE.WORK_PLACES, { employeeId }); }
  private fix(dto: LocationDto) { return { latitude: dto.latitude, longitude: dto.longitude, accuracyM: dto.accuracy }; }

  // ---------- employee self-service ----------

  /** Where am I? Lets the app show "At home, 35 m" before clocking in. Returns no coordinates of any place. */
  @Post('attendance/location-check')
  @HttpCode(200)
  async locationCheck(@CurrentUser() user: AuthUser, @Body() dto: LocationDto) {
    return classifyLocation(this.fix(dto), await this.places(user.employeeId));
  }
  @Get('attendance/today')
  today(@CurrentUser() user: AuthUser) { return this.svc.attendance(ATTENDANCE.TODAY, { employeeId: user.employeeId }); }

  @Post('attendance/clock-in')
  @UseInterceptors(upload)
  async clockIn(@CurrentUser() user: AuthUser, @UploadedFile() file: Express.Multer.File, @Body() dto: ClockDto) {
    const photo = this.photoPayload(file);
    return this.svc.attendance(ATTENDANCE.CLOCK_IN, { employeeId: user.employeeId, photo, note: dto.note, fix: this.fix(dto), places: await this.places(user.employeeId) });
  }

  @Post('attendance/clock-out')
  @UseInterceptors(upload)
  async clockOut(@CurrentUser() user: AuthUser, @UploadedFile() file: Express.Multer.File, @Body() dto: ClockDto) {
    const photo = this.photoPayload(file);
    return this.svc.attendance(ATTENDANCE.CLOCK_OUT, { employeeId: user.employeeId, photo, note: dto.note, fix: this.fix(dto), places: await this.places(user.employeeId) });
  }

  @Get('attendance/me')
  mine(@CurrentUser() user: AuthUser, @Query() q: DateRangeQuery) {
    return this.svc.attendance(ATTENDANCE.HISTORY, { employeeId: user.employeeId, from: q.from, to: q.to });
  }

  // Photos are private: the owner and HR may view them, nobody else.
  @Get('attendance/:id/photo/:kind')
  async photo(@Param('id', ParseIntPipe) id: number, @Param('kind', new ParseEnumPipe(PhotoKind)) kind: PhotoKind, @CurrentUser() user: AuthUser, @Res() res: Response) {
    const p = await this.svc.attendance<{ employeeId: number; base64: string; mimeType: string }>(ATTENDANCE.GET_PHOTO, { id, kind });
    if (user.role !== Role.HR_ADMIN && p.employeeId !== user.employeeId) throw new ForbiddenException('You cannot view this photo');
    res.set({ 'Content-Type': p.mimeType, 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' });
    res.send(Buffer.from(p.base64, 'base64'));
  }

  // ---------- HR monitoring (view only) ----------
  @Get('attendance')
  @Roles(Role.HR_ADMIN)
  async list(@Query() q: ListAttendanceQuery) {
    let employeeIds: number[] | undefined;
    if (q.search?.trim() || q.departmentId) {
      employeeIds = [];
      for (let page = 1; ; page++) {
        const r = await this.svc.employee<{ data: { id: number }[]; total: number }>(EMPLOYEE.LIST, { search: q.search, departmentId: q.departmentId, page, limit: 100 });
        employeeIds.push(...r.data.map((e) => e.id));
        if (employeeIds.length >= r.total || !r.data.length) break;
      }
    }
    const result = await this.svc.attendance<{ data: { employeeId: number }[] }>(ATTENDANCE.LIST, { from: q.from, to: q.to, status: q.status, workMode: q.workMode, page: q.page, limit: q.limit, employeeIds });
    const ids = [...new Set(result.data.map((a) => a.employeeId))];
    const people = await this.svc.employee<any[]>(EMPLOYEE.GET_MANY, { ids });
    const byId = new Map(people.map((p) => [p.id, p]));
    return {
      ...result,
      data: result.data.map((a) => {
        const p = byId.get(a.employeeId);
        return { ...a, employee: p ? { id: p.id, employeeCode: p.employeeCode, fullName: p.fullName, departmentName: p.departmentName, jobPosition: p.jobPosition } : null };
      }),
    };
  }

  @Get('dashboard/summary')
  @Roles(Role.HR_ADMIN)
  async summary() {
    const [stats, today] = await Promise.all([
      this.svc.employee<{ total: number; active: number; inactive: number }>(EMPLOYEE.STATS),
      this.svc.attendance<{ date: string; present: number; onTime: number; late: number; clockedOut: number; presentEmployeeIds: number[] }>(ATTENDANCE.SUMMARY, {}),
    ]);
    const { presentEmployeeIds, ...counts } = today;
    return { employees: stats, today: { ...counts, notClockedIn: Math.max(0, stats.active - today.present) } };
  }
}
