import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseFor } from '@app/common';
import { EmployeeController } from './employee.controller';
import { EmployeeService } from './employee.service';
import { Department, Employee } from './entities';
import { migrations } from './migrations';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), databaseFor('EMPLOYEE_DB_NAME', [Employee, Department], migrations), TypeOrmModule.forFeature([Employee, Department])],
  controllers: [EmployeeController],
  providers: [EmployeeService],
})
export class EmployeeModule {}
