import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { EmploymentStatus } from '@app/common';

// DECIMAL comes back as a string from both MySQL and PostgreSQL.
const decimal = { to: (v: number | null) => v, from: (v: string | null) => (v === null ? null : Number(v)) };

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
  @Column({ length: 254 }) email!: string;
  @Column({ type: 'varchar', length: 30, nullable: true }) phone!: string | null;
  @Column({ name: 'department_id' }) departmentId!: number;
  @ManyToOne(() => Department, { eager: true })
  @JoinColumn({ name: 'department_id' })
  department!: Department;
  @Column({ name: 'job_position', length: 100 }) jobPosition!: string;
  @Column({ name: 'employment_status', type: 'varchar', length: 20, default: EmploymentStatus.PERMANENT }) employmentStatus!: EmploymentStatus;
  @Column({ name: 'join_date', type: 'date' }) joinDate!: string;
  @Column({ name: 'is_active', type: 'boolean', default: true }) isActive!: boolean;
  // Home location for the WFH check. Personal data: only HR's edit form and the server see the coordinates.
  @Column({ name: 'home_label', type: 'varchar', length: 100, nullable: true }) homeLabel!: string | null;
  @Column({ name: 'home_latitude', type: 'decimal', precision: 9, scale: 6, nullable: true, transformer: decimal }) homeLatitude!: number | null;
  @Column({ name: 'home_longitude', type: 'decimal', precision: 9, scale: 6, nullable: true, transformer: decimal }) homeLongitude!: number | null;
  @Column({ name: 'home_radius_m', type: 'int', default: 100 }) homeRadiusM!: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}

@Entity({ name: 'offices' })
export class Office {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ length: 100 }) name!: string;
  @Column({ type: 'decimal', precision: 9, scale: 6, transformer: decimal }) latitude!: number;
  @Column({ type: 'decimal', precision: 9, scale: 6, transformer: decimal }) longitude!: number;
  @Column({ name: 'radius_m', type: 'int', default: 150 }) radiusM!: number;
}
