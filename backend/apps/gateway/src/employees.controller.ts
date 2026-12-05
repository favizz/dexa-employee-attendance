import { BadRequestException, Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { AUTH, AuthUser, EMPLOYEE, Role } from '@app/common';
import { Services } from './clients';
import { CreateEmployeeDto, ListEmployeesQuery, UpdateEmployeeDto } from './dto';
import { CurrentUser, Roles } from './security';

@Controller()
@Roles(Role.HR_ADMIN)
export class EmployeesController {
  constructor(private readonly svc: Services) {}

  @Get('departments')
  departments() { return this.svc.employee(EMPLOYEE.DEPARTMENTS); }

  @Get('employees')
  list(@Query() q: ListEmployeesQuery) { return this.svc.employee(EMPLOYEE.LIST, q); }

  @Get('employees/:id')
  async get(@Param('id', ParseIntPipe) id: number) {
    const employee = await this.svc.employee(EMPLOYEE.GET, { id, withHome: true }); // HR's edit form needs the coordinates
    const account = await this.svc.auth(AUTH.GET_USER, { employeeId: id }).catch(() => null);
    return { ...employee, account };
  }

  // Two services own one "new employee": the profile (employee-service) and the login (auth-service).
  // If the login cannot be created, the profile is removed again (a compensating step), so no half-made employee stays behind.
  @Post('employees')
  async create(@Body() dto: CreateEmployeeDto) {
    const { password, role, ...profile } = dto;
    const employee = await this.svc.employee(EMPLOYEE.CREATE, profile);
    try {
      const account = await this.svc.auth(AUTH.CREATE_USER, { employeeId: employee.id, email: employee.email, password, role: role ?? Role.EMPLOYEE });
      return { ...employee, account };
    } catch (e) {
      await this.svc.employee(EMPLOYEE.REMOVE, { id: employee.id }).catch(() => undefined);
      throw e;
    }
  }

  @Patch('employees/:id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEmployeeDto, @CurrentUser() me: AuthUser) {
    if (id === me.employeeId && (dto.isActive === false || (dto.role && dto.role !== Role.HR_ADMIN))) {
      throw new BadRequestException('You cannot deactivate yourself or remove your own HR access');
    }
    const { password, role, ...profile } = dto;
    const before = await this.svc.employee(EMPLOYEE.GET, { id, withHome: true });
    const employee = Object.keys(profile).length ? await this.svc.employee(EMPLOYEE.UPDATE, { id, data: profile }) : before;

    const accountPatch: Record<string, unknown> = {};
    if (profile.email !== undefined) accountPatch.email = employee.email;
    if (profile.isActive !== undefined) accountPatch.isActive = profile.isActive;
    if (role !== undefined) accountPatch.role = role;
    if (password) accountPatch.password = password;
    let account = null;
    if (Object.keys(accountPatch).length) {
      try { account = await this.svc.auth(AUTH.UPDATE_USER, { employeeId: id, ...accountPatch }); }
      catch (e) {
        // Keep both services consistent: put the profile back the way it was.
        const { fullName, email, phone, departmentId, jobPosition, employmentStatus, joinDate, isActive, homeLabel, homeLatitude, homeLongitude, homeRadiusM } = before;
        await this.svc.employee(EMPLOYEE.UPDATE, {
          id, data: { fullName, email, phone, departmentId, jobPosition, employmentStatus, joinDate, isActive, homeLabel, homeLatitude, homeLongitude, homeRadiusM },
        }).catch(() => undefined);
        throw e;
      }
    } else {
      account = await this.svc.auth(AUTH.GET_USER, { employeeId: id }).catch(() => null);
    }
    return { ...employee, account };
  }
}
