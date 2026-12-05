import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { SERVICES } from '@app/common';
import { AttendanceController } from './attendance.controller';
import { AuthController } from './auth.controller';
import { Services } from './clients';
import { EmployeesController } from './employees.controller';
import { JwtAuthGuard, RolesGuard } from './security';

const tcpClient = (name: string, hostKey: string, portKey: string, defaultPort: number) => ({
  name,
  inject: [ConfigService],
  useFactory: (c: ConfigService) => ({
    transport: Transport.TCP as const,
    options: { host: c.get<string>(hostKey, '127.0.0.1'), port: Number(c.get(portKey, defaultPort)) },
  }),
});

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ClientsModule.registerAsync([
      tcpClient(SERVICES.AUTH, 'AUTH_HOST', 'AUTH_PORT', 4001),
      tcpClient(SERVICES.EMPLOYEE, 'EMPLOYEE_HOST', 'EMPLOYEE_PORT', 4002),
      tcpClient(SERVICES.ATTENDANCE, 'ATTENDANCE_HOST', 'ATTENDANCE_PORT', 4003),
    ]),
    // The gateway only verifies tokens; the auth service signs them with the same secret.
    JwtModule.registerAsync({ inject: [ConfigService], useFactory: (c: ConfigService) => ({ secret: c.getOrThrow<string>('JWT_SECRET') }) }),
  ],
  controllers: [AuthController, EmployeesController, AttendanceController],
  providers: [Services, { provide: APP_GUARD, useClass: JwtAuthGuard }, { provide: APP_GUARD, useClass: RolesGuard }],
})
export class AppModule {}
