import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { EmploymentStatus } from '@app/common';

// Column types are the ones MySQL and PostgreSQL share; the real DDL lives in ./migrations.
@Entity({ name: 'departments' })
export class Department {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ length: 80 }) name!: string;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
}

@Entity({ name: 'employees' })
export class Employee {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ name: 'employee_code', length: 20 }) employeeCode!: string;
  @Column({ name: 'full_name', length: 120 }) fullName!: string;
  @Column({ length: 150 }) email!: string;
  @Column({ type: 'varchar', length: 30, nullable: true }) phone!: string | null;
  @Column({ name: 'department_id' }) departmentId!: number;
  @ManyToOne(() => Department, { eager: true })
  @JoinColumn({ name: 'department_id' })
  department!: Department;
  @Column({ name: 'job_position', length: 100 }) jobPosition!: string;
  @Column({ name: 'employment_status', type: 'varchar', length: 20, default: EmploymentStatus.PERMANENT }) employmentStatus!: EmploymentStatus;
  @Column({ name: 'join_date', type: 'date' }) joinDate!: string;
  @Column({ name: 'is_active', type: 'boolean', default: true }) isActive!: boolean;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}
