import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseFor } from '@app/common';
import { AttendanceController } from './attendance.controller';
import { Attendance, AttendancePhoto } from './attendance.entity';
import { AttendanceService } from './attendance.service';
import { migrations } from './migrations';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    databaseFor('ATTENDANCE_DB_NAME', [Attendance, AttendancePhoto], migrations),
    TypeOrmModule.forFeature([Attendance, AttendancePhoto]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
})
export class AttendanceModule {}
