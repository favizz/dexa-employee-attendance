import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseFor } from '@app/common';
import { EmployeeController } from './employee.controller';
import { EmployeeService } from './employee.service';
import { Department, Employee, Office } from './entities';
import { migrations } from './migrations';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), databaseFor('EMPLOYEE_DB_NAME', [Employee, Department, Office], migrations), TypeOrmModule.forFeature([Employee, Department, Office])],
  controllers: [EmployeeController],
  providers: [EmployeeService],
})
export class EmployeeModule {}
