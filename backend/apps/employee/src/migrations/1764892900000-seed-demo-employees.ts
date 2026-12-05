import { MigrationInterface, QueryRunner } from 'typeorm';
import { insertRows } from '@app/common';

// Demo data. IDs are fixed because auth-service seeds the matching logins (employee_id 1-5).
const DEPARTMENTS = ['Human Resources', 'Engineering', 'Finance', 'Sales & Marketing', 'Operations'];
const EMPLOYEES = [
  ['Rina Wulandari', 'hr@dexa.test', 1, 'HR Manager', 'PERMANENT', '2021-03-01'],
  ['Budi Santoso', 'budi@dexa.test', 2, 'Backend Engineer', 'PERMANENT', '2022-07-18'],
  ['Sari Putri', 'sari@dexa.test', 2, 'Frontend Engineer', 'CONTRACT', '2024-01-08'],
  ['Andi Pratama', 'andi@dexa.test', 3, 'Finance Staff', 'PROBATION', '2026-10-01'],
  ['Dewi Lestari', 'dewi@dexa.test', 4, 'Marketing Specialist', 'PERMANENT', '2023-05-15'],
] as const;

export class SeedDemoEmployees1764892900000 implements MigrationInterface {
  name = 'SeedDemoEmployees1764892900000';

  async up(qr: QueryRunner): Promise<void> {
    await insertRows(qr, 'departments', DEPARTMENTS.map((name, i) => ({ id: i + 1, name })));
    await insertRows(qr, 'employees', EMPLOYEES.map(([full_name, email, department_id, job_position, employment_status, join_date], i) => ({
      id: i + 1, employee_code: `DXA-${String(i + 1).padStart(4, '0')}`, full_name, email,
      phone: `0812000000${String(i + 1).padStart(2, '0')}`, department_id, job_position, employment_status, join_date,
    })));
    // PostgreSQL sequences do not move when IDs are inserted explicitly; MySQL's AUTO_INCREMENT does.
    if (qr.connection.options.type === 'postgres') {
      for (const table of ['departments', 'employees']) {
        await qr.query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT MAX(id) FROM ${table}))`);
      }
    }
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`DELETE FROM employees WHERE id <= 5`);
    await qr.query(`DELETE FROM departments WHERE id <= 5`);
  }
}
