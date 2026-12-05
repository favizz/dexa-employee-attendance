import { MigrationInterface, QueryRunner, Table } from 'typeorm';
import { columnTypes } from '@app/common';

// employee-service owns departments and the employee master data.
export class CreateEmployees1764892800000 implements MigrationInterface {
  name = 'CreateEmployees1764892800000';

  async up(qr: QueryRunner): Promise<void> {
    const t = columnTypes(qr);
    await qr.createTable(new Table({
      name: 'departments',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'name', type: 'varchar', length: '80' },
        { name: 'created_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
      ],
      uniques: [{ name: 'uq_departments_name', columnNames: ['name'] }],
    }));
    await qr.createTable(new Table({
      name: 'employees',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'employee_code', type: 'varchar', length: '20' },
        { name: 'full_name', type: 'varchar', length: '120' },
        { name: 'email', type: 'varchar', length: '150' },
        { name: 'phone', type: 'varchar', length: '30', isNullable: true },
        { name: 'department_id', type: 'int' },
        { name: 'job_position', type: 'varchar', length: '100' },
        { name: 'employment_status', type: 'varchar', length: '20', default: "'PERMANENT'" },
        { name: 'join_date', type: 'date' },
        { name: 'is_active', type: 'boolean', default: true },
        { name: 'created_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
        { name: 'updated_at', type: t.datetime, default: 'CURRENT_TIMESTAMP' },
      ],
      uniques: [
        { name: 'uq_employees_code', columnNames: ['employee_code'] },
        { name: 'uq_employees_email', columnNames: ['email'] },
      ],
      indices: [
        { name: 'idx_employees_department', columnNames: ['department_id'] },
        { name: 'idx_employees_name', columnNames: ['full_name'] },
      ],
      foreignKeys: [
        { name: 'fk_employees_department', columnNames: ['department_id'], referencedTableName: 'departments', referencedColumnNames: ['id'] },
      ],
    }));
    await qr.query(`ALTER TABLE employees ADD CONSTRAINT ck_employees_status CHECK (employment_status IN ('PERMANENT', 'CONTRACT', 'PROBATION', 'INTERN'))`);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.dropTable('employees');
    await qr.dropTable('departments');
  }
}
