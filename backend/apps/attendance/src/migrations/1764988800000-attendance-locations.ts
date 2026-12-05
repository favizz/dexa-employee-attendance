import { MigrationInterface, QueryRunner, Table, TableColumn, TableIndex } from 'typeorm';
import { columnTypes } from '@app/common';

// Where each clock-in and clock-out happened. Coordinates are rounded to 4 decimals (about 11 m) and are never
// sent back by the API; HR sees the work mode, the matched place and the distance.
export class AttendanceLocations1764988800000 implements MigrationInterface {
  name = 'AttendanceLocations1764988800000';

  async up(qr: QueryRunner): Promise<void> {
    const t = columnTypes(qr);
    await qr.addColumn('attendances', new TableColumn({ name: 'work_mode', type: 'varchar', length: '10', isNullable: true }));
    await qr.query(`ALTER TABLE attendances ADD CONSTRAINT ck_attendances_work_mode CHECK (work_mode IN ('WFH', 'WFO', 'OUTSIDE', 'UNVERIFIED'))`);
    await qr.createIndex('attendances', new TableIndex({ name: 'idx_attendance_day_mode', columnNames: ['work_date', 'work_mode'] }));
    await qr.createTable(new Table({
      name: 'attendance_locations',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'attendance_id', type: 'int' },
        { name: 'kind', type: 'varchar', length: '3' },
        { name: 'latitude', type: 'decimal', precision: 7, scale: 4 },
        { name: 'longitude', type: 'decimal', precision: 8, scale: 4 },
        { name: 'accuracy_m', type: 'int' },
        { name: 'mode', type: 'varchar', length: '10' },
        { name: 'place', type: 'varchar', length: '100', isNullable: true },
        { name: 'distance_m', type: 'int', isNullable: true },
        { name: 'created_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
      ],
      uniques: [{ name: 'uq_location_attendance_kind', columnNames: ['attendance_id', 'kind'] }],
      foreignKeys: [{ name: 'fk_location_attendance', columnNames: ['attendance_id'], referencedTableName: 'attendances', referencedColumnNames: ['id'], onDelete: 'CASCADE' }],
    }));
    await qr.query(`ALTER TABLE attendance_locations ADD CONSTRAINT ck_location_kind CHECK (kind IN ('IN', 'OUT'))`);
    await qr.query(`ALTER TABLE attendance_locations ADD CONSTRAINT ck_location_mode CHECK (mode IN ('WFH', 'WFO', 'OUTSIDE', 'UNVERIFIED'))`);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.dropTable('attendance_locations');
    await qr.dropIndex('attendances', 'idx_attendance_day_mode');
    await qr.query('ALTER TABLE attendances DROP CONSTRAINT ck_attendances_work_mode');
    await qr.dropColumn('attendances', 'work_mode');
  }
}
