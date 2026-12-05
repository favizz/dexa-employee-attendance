import { MigrationInterface, QueryRunner, Table } from 'typeorm';
import { columnTypes } from '@app/common';

// attendance-service owns attendance records and their photos.
// One row per employee per work day (company time zone), enforced by a unique key.
export class CreateAttendances1764892800000 implements MigrationInterface {
  name = 'CreateAttendances1764892800000';

  async up(qr: QueryRunner): Promise<void> {
    const t = columnTypes(qr);
    await qr.createTable(new Table({
      name: 'attendances',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'employee_id', type: 'int' },
        { name: 'work_date', type: 'date' },
        { name: 'clock_in_at', type: t.datetime },
        { name: 'clock_in_note', type: 'varchar', length: '255', isNullable: true },
        { name: 'clock_out_at', type: t.datetime, isNullable: true },
        { name: 'clock_out_note', type: 'varchar', length: '255', isNullable: true },
        { name: 'status', type: 'varchar', length: '10' },
        { name: 'created_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
        { name: 'updated_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
      ],
      uniques: [{ name: 'uq_attendance_employee_day', columnNames: ['employee_id', 'work_date'] }],
      indices: [{ name: 'idx_attendance_work_date', columnNames: ['work_date'] }],
    }));
    await qr.query(`ALTER TABLE attendances ADD CONSTRAINT ck_attendances_status CHECK (status IN ('ON_TIME', 'LATE'))`);

    await qr.createTable(new Table({
      name: 'attendance_photos',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'attendance_id', type: 'int' },
        { name: 'kind', type: 'varchar', length: '3' },
        { name: 'mime_type', type: 'varchar', length: '20' },
        { name: 'size_bytes', type: 'int' },
        { name: 'data', type: t.binary },
        { name: 'created_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
      ],
      uniques: [{ name: 'uq_photo_attendance_kind', columnNames: ['attendance_id', 'kind'] }],
      foreignKeys: [{
        name: 'fk_photo_attendance', columnNames: ['attendance_id'], referencedTableName: 'attendances', referencedColumnNames: ['id'], onDelete: 'CASCADE',
      }],
    }));
    await qr.query(`ALTER TABLE attendance_photos ADD CONSTRAINT ck_photo_kind CHECK (kind IN ('IN', 'OUT'))`);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.dropTable('attendance_photos');
    await qr.dropTable('attendances');
  }
}
