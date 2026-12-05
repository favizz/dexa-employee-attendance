import { ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { AttendanceStatus } from '@app/common';
import { Attendance, AttendanceLocation, AttendancePhoto } from './attendance.entity';
import { AttendanceService } from './attendance.service';

const config = new ConfigService({ APP_TIMEZONE: 'Asia/Jakarta', SHIFT_START: '09:00', SHIFT_END: '18:00' });
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const photo = { base64: JPEG.toString('base64'), mimeType: 'image/jpeg' };
const places = [{ kind: 'HOME' as const, name: 'Home', latitude: -6.595, longitude: 106.816, radiusM: 100 }];
const fix = { latitude: -6.5951234, longitude: 106.8161234, accuracyM: 12.4 }; // about 15 m from home

function setup(existing: any = null) {
  const repo: any = { exist: jest.fn().mockResolvedValue(!!existing), findOne: jest.fn().mockResolvedValue(existing) };
  const locations: any = { find: jest.fn().mockResolvedValue([]) };
  // A fake transaction manager that records what was written.
  const writes: { entity: unknown; value: any }[] = [];
  const manager: any = {
    create: (_e: unknown, x: any) => x,
    save: jest.fn(async (entity: unknown, x: any) => { writes.push({ entity, value: x }); return { id: 7, ...x }; }),
    insert: jest.fn(async (entity: unknown, x: any) => { writes.push({ entity, value: x }); }),
  };
  const dataSource: any = { transaction: (fn: (m: any) => unknown) => fn(manager) };
  const svc = new AttendanceService(repo, {} as any, locations, dataSource, config);
  return { svc, repo, manager, writes };
}
const status = (e: unknown) => ((e as RpcException).getError() as any).status;

describe('AttendanceService', () => {
  it('marks clock-ins after the shift start as late, in company time', () => {
    const { svc } = setup();
    expect(svc.statusFor(new Date('2026-12-04T01:59:00Z'))).toBe(AttendanceStatus.ON_TIME); // 08:59 WIB
    expect(svc.statusFor(new Date('2026-12-04T02:00:00Z'))).toBe(AttendanceStatus.ON_TIME); // 09:00 WIB
    expect(svc.statusFor(new Date('2026-12-04T02:01:00Z'))).toBe(AttendanceStatus.LATE); // 09:01 WIB
  });

  it('records the server time, the Jakarta work date and the photo in one transaction', async () => {
    const { svc, writes } = setup();
    jest.spyOn(svc, 'now').mockReturnValue(new Date('2026-12-03T23:30:00Z')); // 06:30 WIB on 4 Dec
    const res = await svc.clockIn({ employeeId: 2, photo, note: ' WFH ', fix, places });
    expect(res.workDate).toBe('2026-12-04');
    expect(res.status).toBe(AttendanceStatus.ON_TIME);
    expect(writes[0]).toMatchObject({ entity: Attendance, value: { employeeId: 2, clockInNote: 'WFH' } });
    expect(writes[1]).toMatchObject({ entity: AttendancePhoto, value: { attendanceId: 7, kind: 'IN', mimeType: 'image/jpeg', sizeBytes: JPEG.length } });
  });

  it('classifies the location and stores only rounded coordinates with it', async () => {
    const { svc, writes } = setup();
    const res = await svc.clockIn({ employeeId: 2, photo, fix, places });
    expect(writes[0].value).toMatchObject({ workMode: 'WFH' });
    expect(writes[2]).toMatchObject({
      entity: AttendanceLocation,
      value: { attendanceId: 7, kind: 'IN', mode: 'WFH', place: 'Home', latitude: -6.5951, longitude: 106.8161, accuracyM: 12 },
    });
    expect(res).not.toHaveProperty('latitude');
    expect(JSON.stringify(res)).not.toMatch(/-6\.59|106\.81/); // no coordinates in what the API returns
  });

  it('refuses a clock-in without a location, before writing anything', async () => {
    const { svc, writes } = setup();
    await svc.clockIn({ employeeId: 2, photo, fix: undefined as any, places }).then(
      () => { throw new Error('should fail'); },
      (e) => expect(status(e)).toBe(400),
    );
    expect(writes).toHaveLength(0);
  });

  it('rejects a second clock-in on the same day without writing anything', async () => {
    const { svc, writes } = setup({ id: 1 });
    await expect(svc.clockIn({ employeeId: 2, photo, fix, places })).rejects.toBeInstanceOf(RpcException);
    await svc.clockIn({ employeeId: 2, photo, fix, places }).catch((e) => expect(status(e)).toBe(409));
    expect(writes).toHaveLength(0);
  });

  it('rejects a file that only claims to be an image', async () => {
    const { svc, writes } = setup();
    const fake = { base64: Buffer.from('not an image').toString('base64'), mimeType: 'image/jpeg' };
    await svc.clockIn({ employeeId: 2, photo: fake, fix, places }).then(
      () => { throw new Error('should fail'); },
      (e) => expect(status(e)).toBe(400),
    );
    expect(writes).toHaveLength(0);
  });

  it('requires a clock-in before clock-out', async () => {
    const { svc } = setup(null);
    await svc.clockOut({ employeeId: 2, photo, fix, places }).then(
      () => { throw new Error('should fail'); },
      (e) => expect(status(e)).toBe(400),
    );
  });
});
