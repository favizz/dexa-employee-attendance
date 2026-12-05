import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { call, SERVICES } from '@app/common';

// Thin typed access to the three services over TCP.
@Injectable()
export class Services {
  constructor(
    @Inject(SERVICES.AUTH) private readonly authClient: ClientProxy,
    @Inject(SERVICES.EMPLOYEE) private readonly employeeClient: ClientProxy,
    @Inject(SERVICES.ATTENDANCE) private readonly attendanceClient: ClientProxy,
  ) {}

  auth<T = any>(pattern: string, data?: unknown) { return call<T>(this.authClient, pattern, data); }
  employee<T = any>(pattern: string, data?: unknown) { return call<T>(this.employeeClient, pattern, data); }
  attendance<T = any>(pattern: string, data?: unknown) { return call<T>(this.attendanceClient, pattern, data); }
}
