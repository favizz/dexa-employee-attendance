import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ATTENDANCE } from '@app/common';
import { AttendanceService, ClockInput, ListInput } from './attendance.service';

@Controller()
export class AttendanceController {
  constructor(private readonly svc: AttendanceService) {}

  @MessagePattern(ATTENDANCE.CLOCK_IN) clockIn(@Payload() d: ClockInput) { return this.svc.clockIn(d); }
  @MessagePattern(ATTENDANCE.CLOCK_OUT) clockOut(@Payload() d: ClockInput) { return this.svc.clockOut(d); }
  @MessagePattern(ATTENDANCE.TODAY) today(@Payload() d: { employeeId: number }) { return this.svc.today(d.employeeId); }
  @MessagePattern(ATTENDANCE.HISTORY) history(@Payload() d: { employeeId: number; from?: string; to?: string }) { return this.svc.history(d.employeeId, d.from, d.to); }
  @MessagePattern(ATTENDANCE.LIST) list(@Payload() d: ListInput) { return this.svc.list(d); }
  @MessagePattern(ATTENDANCE.GET_PHOTO) photo(@Payload() d: { id: number; kind: 'in' | 'out' }) { return this.svc.photo(d.id, d.kind); }
  @MessagePattern(ATTENDANCE.SUMMARY) summary(@Payload() d: { date?: string }) { return this.svc.summary(d?.date); }
}
