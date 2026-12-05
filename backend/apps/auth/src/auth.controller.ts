import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AUTH } from '@app/common';
import { AuthService, CreateUserInput, UpdateUserInput } from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @MessagePattern(AUTH.LOGIN)
  login(@Payload() data: { email: string; password: string }) { return this.auth.login(data.email, data.password); }

  @MessagePattern(AUTH.CREATE_USER)
  create(@Payload() data: CreateUserInput) { return this.auth.create(data); }

  @MessagePattern(AUTH.UPDATE_USER)
  update(@Payload() data: UpdateUserInput) { return this.auth.update(data); }

  @MessagePattern(AUTH.GET_USER)
  get(@Payload() data: { employeeId: number }) { return this.auth.getByEmployee(data.employeeId); }

  @MessagePattern(AUTH.DELETE_USER)
  remove(@Payload() data: { employeeId: number }) { return this.auth.deleteByEmployee(data.employeeId); }
}
