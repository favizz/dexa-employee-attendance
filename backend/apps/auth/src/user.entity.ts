import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Role } from '@app/common';

// Column types are the ones MySQL and PostgreSQL share; the real DDL lives in ./migrations.
@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ name: 'employee_id' }) employeeId!: number;
  @Column({ length: 254 }) email!: string;
  @Column({ name: 'password_hash', length: 100, select: false }) passwordHash!: string;
  @Column({ type: 'varchar', length: 20, default: Role.EMPLOYEE }) role!: Role;
  @Column({ name: 'is_active', type: 'boolean', default: true }) isActive!: boolean;
  @Column({ name: 'last_login_at', type: 'timestamp', nullable: true }) lastLoginAt!: Date | null;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}
