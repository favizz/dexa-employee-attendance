import { MigrationInterface, QueryRunner } from 'typeorm';

// RFC 5321 allows email addresses up to 254 characters; the column was 150.
export class WidenEmployeeEmail1764979200000 implements MigrationInterface {
  name = 'WidenEmployeeEmail1764979200000';

  async up(qr: QueryRunner): Promise<void> {
    await qr.query(qr.connection.options.type === 'postgres'
      ? 'ALTER TABLE employees ALTER COLUMN email TYPE varchar(254)'
      : 'ALTER TABLE employees MODIFY email varchar(254) NOT NULL');
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(qr.connection.options.type === 'postgres'
      ? 'ALTER TABLE employees ALTER COLUMN email TYPE varchar(150)'
      : 'ALTER TABLE employees MODIFY email varchar(150) NOT NULL');
  }
}
