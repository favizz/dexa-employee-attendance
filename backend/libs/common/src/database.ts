import { DynamicModule } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ColumnType, QueryFailedError, QueryRunner } from 'typeorm';

// MySQL is the default (local and Docker). PostgreSQL is used for the cloud deployment (Neon).
export type Dialect = 'mysql' | 'postgres';
export const dialect = (): Dialect => (process.env.DB_TYPE === 'postgres' ? 'postgres' : 'mysql');

// Column types that differ between the two engines. Entity decorators read these when the module loads,
// so DB_TYPE must be set before the entities are imported (each main.ts loads dotenv first).
export const binaryColumnType = (): ColumnType => (dialect() === 'postgres' ? 'bytea' : 'longblob');

/** Column types for migrations, picked from the connection the migration runs on. */
export const columnTypes = (qr: QueryRunner) => {
  const pg = qr.connection.options.type === 'postgres';
  return { datetime: pg ? 'timestamptz' : 'datetime', binary: pg ? 'bytea' : 'longblob', pg };
};

/** True when a write failed on a unique key (MySQL ER_DUP_ENTRY, PostgreSQL 23505). */
export const isUniqueViolation = (e: unknown): boolean => {
  const code = e instanceof QueryFailedError ? (e as any).driverError?.code : undefined;
  return code === 'ER_DUP_ENTRY' || code === '23505';
};

// Each service owns one database (database-per-service). Its schema is versioned as TypeORM migrations
// that run when the service starts; TypeORM never alters tables on its own (synchronize: false).
export function databaseFor(dbNameKey: string, entities: Function[], migrations: Function[] = []): DynamicModule {
  return TypeOrmModule.forRootAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => {
      const ssl = config.get('DB_SSL') === 'true' ? { rejectUnauthorized: config.get('DB_SSL_REJECT_UNAUTHORIZED') !== 'false' } : undefined;
      const common = {
        host: config.get<string>('DB_HOST', '127.0.0.1'),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>(dbNameKey),
        entities,
        migrations,
        migrationsRun: true,
        synchronize: false,
        ssl,
      };
      if (dialect() === 'postgres') {
        return { ...common, type: 'postgres' as const, port: Number(config.get('DB_PORT', 5432)), migrationsTransactionMode: 'each' as const };
      }
      return {
        ...common,
        type: 'mysql' as const,
        port: Number(config.get('DB_PORT', 3306)),
        timezone: 'Z',
        dateStrings: ['DATE'],
        // MySQL 8's default login (caching_sha2_password) needs TLS or the server's RSA key on a fresh connection.
        // DB_SSL=true uses TLS; DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true is only meant for the local Docker database.
        extra: { allowPublicKeyRetrieval: config.get('DB_ALLOW_PUBLIC_KEY_RETRIEVAL') === 'true' },
      };
    },
  });
}

/** Inserts plain rows by column name in a migration, with driver-specific parameter placeholders. */
export async function insertRows(qr: QueryRunner, table: string, rows: Record<string, unknown>[]): Promise<void> {
  const cols = Object.keys(rows[0]);
  const params: Record<string, unknown> = {};
  const tuples = rows.map((row, i) => `(${cols.map((c) => { params[`${c}_${i}`] = row[c]; return `:${c}_${i}`; }).join(', ')})`);
  const [sql, values] = qr.connection.driver.escapeQueryWithParameters(
    `INSERT INTO ${table} (${cols.join(', ')}) VALUES ${tuples.join(', ')}`, params, {},
  );
  await qr.query(sql, values);
}
