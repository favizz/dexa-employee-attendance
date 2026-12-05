import { MigrationInterface, QueryRunner } from 'typeorm';

// RFC 5321 allows email addresses up to 254 characters; the column was 150.
export class WidenUserEmail1764979200000 implements MigrationInterface {
  name = 'WidenUserEmail1764979200000';

  async up(qr: QueryRunner): Promise<void> {
    await qr.query(qr.connection.options.type === 'postgres'
      ? 'ALTER TABLE users ALTER COLUMN email TYPE varchar(254)'
      : 'ALTER TABLE users MODIFY email varchar(254) NOT NULL');
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(qr.connection.options.type === 'postgres'
      ? 'ALTER TABLE users ALTER COLUMN email TYPE varchar(150)'
      : 'ALTER TABLE users MODIFY email varchar(150) NOT NULL');
  }
}
