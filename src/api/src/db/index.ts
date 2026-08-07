import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { fileURLToPath } from 'node:url';

import * as schema from './schema.js';

export type Database = ReturnType<typeof createDatabase>['db'];

export const migrationsFolder = fileURLToPath(
  new URL('../../drizzle', import.meta.url),
);

/**
 * Creates an isolated database handle. Migrations are *not* run here — call
 * `runMigrations` explicitly so that importing this module never writes to disk
 * (which would make tests and tooling imports destructive).
 */
export function createDatabase(url: string) {
  const sqlite = new Database(url);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  const db = drizzle(sqlite, { schema });

  return {
    db,
    close: () => sqlite.close(),
  };
}

export function runMigrations(db: Database): void {
  migrate(db, { migrationsFolder });
}
