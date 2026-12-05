import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AttendanceModule } from './attendance.module';

async function bootstrap() {
  const port = Number(process.env.ATTENDANCE_PORT ?? 4003);
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AttendanceModule, { transport: Transport.TCP, options: { host: '0.0.0.0', port } });
  await app.listen();
  new Logger('attendance-service').log(`listening on TCP ${port}`);
}
bootstrap();
