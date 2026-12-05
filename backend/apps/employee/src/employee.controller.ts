import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EMPLOYEE } from '@app/common';
import { EmployeeInput, EmployeeService, ListQuery } from './employee.service';

@Controller()
export class EmployeeController {
  constructor(private readonly svc: EmployeeService) {}

  @MessagePattern(EMPLOYEE.LIST) list(@Payload() q: ListQuery) { return this.svc.list(q); }
  @MessagePattern(EMPLOYEE.GET) get(@Payload() d: { id: number; withHome?: boolean }) { return this.svc.get(d.id, d.withHome); }
  @MessagePattern(EMPLOYEE.GET_MANY) getMany(@Payload() d: { ids: number[] }) { return this.svc.getMany(d.ids); }
  @MessagePattern(EMPLOYEE.CREATE) create(@Payload() d: EmployeeInput) { return this.svc.create(d); }
  @MessagePattern(EMPLOYEE.UPDATE) update(@Payload() d: { id: number; data: Partial<EmployeeInput> }) { return this.svc.update(d.id, d.data); }
  @MessagePattern(EMPLOYEE.REMOVE) remove(@Payload() d: { id: number }) { return this.svc.remove(d.id); }
  @MessagePattern(EMPLOYEE.STATS) stats() { return this.svc.stats(); }
  @MessagePattern(EMPLOYEE.DEPARTMENTS) departments() { return this.svc.departmentsList(); }
  @MessagePattern(EMPLOYEE.WORK_PLACES) workPlaces(@Payload() d: { employeeId: number }) { return this.svc.workPlaces(d.employeeId); }
}
