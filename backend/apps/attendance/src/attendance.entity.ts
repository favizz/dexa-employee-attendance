import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AttendanceStatus, binaryColumnType } from '@app/common';

// Column types are the ones MySQL and PostgreSQL share; the real DDL lives in ./migrations.
@Entity({ name: 'attendances' })
export class Attendance {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ name: 'employee_id' }) employeeId!: number;
  @Column({ name: 'work_date', type: 'date' }) workDate!: string;
  @Column({ name: 'clock_in_at', type: 'timestamp' }) clockInAt!: Date;
  @Column({ name: 'clock_in_note', type: 'varchar', length: 255, nullable: true }) clockInNote!: string | null;
  @Column({ name: 'clock_out_at', type: 'timestamp', nullable: true }) clockOutAt!: Date | null;
  @Column({ name: 'clock_out_note', type: 'varchar', length: 255, nullable: true }) clockOutNote!: string | null;
  @Column({ type: 'varchar', length: 10 }) status!: AttendanceStatus;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}

export type PhotoKind = 'IN' | 'OUT';

// Photos live in the attendance database, not on the container's disk, so any instance can serve them
// and a redeploy loses nothing.
@Entity({ name: 'attendance_photos' })
export class AttendancePhoto {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ name: 'attendance_id' }) attendanceId!: number;
  @Column({ type: 'varchar', length: 3 }) kind!: PhotoKind;
  @Column({ name: 'mime_type', length: 20 }) mimeType!: string;
  @Column({ name: 'size_bytes' }) sizeBytes!: number;
  @Column({ type: binaryColumnType(), select: false }) data!: Buffer;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
}
