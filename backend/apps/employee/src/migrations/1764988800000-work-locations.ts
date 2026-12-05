import { MigrationInterface, QueryRunner, Table, TableColumn } from 'typeorm';
import { columnTypes, insertRows } from '@app/common';

// Where people work: each employee's home (for WFH) and the company's offices (for WFO).
// The demo coordinates are neighbourhood centres, not real addresses.
const DEMO_HOMES = [
  { id: 1, label: 'Pondok Indah, Jakarta Selatan', lat: -6.265, lng: 106.784 },
  { id: 2, label: 'Bekasi Barat, Bekasi', lat: -6.234, lng: 106.99 },
  { id: 3, label: 'Beji, Depok', lat: -6.402, lng: 106.794 },
  { id: 4, label: 'Cipondoh, Tangerang', lat: -6.178, lng: 106.63 },
  { id: 5, label: 'Bogor Tengah, Bogor', lat: -6.595, lng: 106.816 },
];

export class WorkLocations1764988800000 implements MigrationInterface {
  name = 'WorkLocations1764988800000';

  async up(qr: QueryRunner): Promise<void> {
    const t = columnTypes(qr);
    await qr.addColumns('employees', [
      new TableColumn({ name: 'home_label', type: 'varchar', length: '100', isNullable: true }),
      new TableColumn({ name: 'home_latitude', type: 'decimal', precision: 9, scale: 6, isNullable: true }),
      new TableColumn({ name: 'home_longitude', type: 'decimal', precision: 9, scale: 6, isNullable: true }),
      new TableColumn({ name: 'home_radius_m', type: 'int', default: 100 }),
    ]);
    await qr.createTable(new Table({
      name: 'offices',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'name', type: 'varchar', length: '100' },
        { name: 'latitude', type: 'decimal', precision: 9, scale: 6 },
        { name: 'longitude', type: 'decimal', precision: 9, scale: 6 },
        { name: 'radius_m', type: 'int', default: 150 },
        { name: 'created_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
      ],
      uniques: [{ name: 'uq_offices_name', columnNames: ['name'] }],
    }));
    await insertRows(qr, 'offices', [{ name: 'Dexa Group HQ, Bintaro', latitude: -6.2735, longitude: 106.7192, radius_m: 150 }]);
    for (const h of DEMO_HOMES) {
      const [sql, params] = qr.connection.driver.escapeQueryWithParameters(
        'UPDATE employees SET home_label = :label, home_latitude = :lat, home_longitude = :lng WHERE id = :id', h, {},
      );
      await qr.query(sql, params);
    }
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.dropTable('offices');
    for (const c of ['home_radius_m', 'home_longitude', 'home_latitude', 'home_label']) await qr.dropColumn('employees', c);
  }
}
