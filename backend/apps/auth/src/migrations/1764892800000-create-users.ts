import { MigrationInterface, QueryRunner, Table } from 'typeorm';
import { columnTypes } from '@app/common';

// auth-service owns the logins. employee_id points at employee-service's data by plain ID (no cross-database key).
export class CreateUsers1764892800000 implements MigrationInterface {
  name = 'CreateUsers1764892800000';

  async up(qr: QueryRunner): Promise<void> {
    const t = columnTypes(qr);
    await qr.createTable(new Table({
      name: 'users',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'employee_id', type: 'int' },
        { name: 'email', type: 'varchar', length: '150' },
        { name: 'password_hash', type: 'varchar', length: '100' },
        { name: 'role', type: 'varchar', length: '20', default: "'EMPLOYEE'" },
        { name: 'is_active', type: 'boolean', default: true },
        { name: 'last_login_at', type: t.datetime, isNullable: true },
        { name: 'created_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
        { name: 'updated_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
      ],
      uniques: [
        { name: 'uq_users_email', columnNames: ['email'] },
        { name: 'uq_users_employee', columnNames: ['employee_id'] },
      ],
    }));
    await qr.query(`ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (role IN ('EMPLOYEE', 'HR_ADMIN'))`);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.dropTable('users');
  }
}
