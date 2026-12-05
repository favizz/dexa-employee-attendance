import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AttendanceStatus, binaryColumnType, WorkMode } from '@app/common';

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
  /** Work mode of the clock-in (WFH, WFO, OUTSIDE, UNVERIFIED); null for records made before location checks. */
  @Column({ name: 'work_mode', type: 'varchar', length: 10, nullable: true }) workMode!: WorkMode | null;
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

const decimal = { to: (v: number) => v, from: (v: string) => Number(v) };

@Entity({ name: 'attendance_locations' })
export class AttendanceLocation {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ name: 'attendance_id' }) attendanceId!: number;
  @Column({ type: 'varchar', length: 3 }) kind!: PhotoKind;
  // Personal data: never selected unless asked for explicitly, and never returned by the API.
  @Column({ type: 'decimal', precision: 7, scale: 4, select: false, transformer: decimal }) latitude!: number;
  @Column({ type: 'decimal', precision: 8, scale: 4, select: false, transformer: decimal }) longitude!: number;
  @Column({ name: 'accuracy_m', type: 'int' }) accuracyM!: number;
  @Column({ type: 'varchar', length: 10 }) mode!: WorkMode;
  @Column({ type: 'varchar', length: 100, nullable: true }) place!: string | null;
  @Column({ name: 'distance_m', type: 'int', nullable: true }) distanceM!: number | null;
  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
}
