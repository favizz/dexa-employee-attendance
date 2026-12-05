import { MigrationInterface, QueryRunner } from 'typeorm';
import { insertRows } from '@app/common';

// Demo logins for the seeded employees (employee-service seeds the same IDs). Every password is: Password123!
const HASH = '$2b$10$eCT3kp9s66ZUErP1.f4knu95r4/tefMZpJ4eLdE.uyusrNJCNcA.q';
const USERS = [
  { employee_id: 1, email: 'hr@dexa.test', role: 'HR_ADMIN' },
  { employee_id: 2, email: 'budi@dexa.test', role: 'EMPLOYEE' },
  { employee_id: 3, email: 'sari@dexa.test', role: 'EMPLOYEE' },
  { employee_id: 4, email: 'andi@dexa.test', role: 'EMPLOYEE' },
  { employee_id: 5, email: 'dewi@dexa.test', role: 'EMPLOYEE' },
];

export class SeedDemoUsers1764892900000 implements MigrationInterface {
  name = 'SeedDemoUsers1764892900000';

  async up(qr: QueryRunner): Promise<void> {
    await insertRows(qr, 'users', USERS.map((u) => ({ ...u, password_hash: HASH })));
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`DELETE FROM users WHERE employee_id <= 5`);
  }
}
