import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from '../schema/index';

function openSqlite(filePath: string): {
  sqlite: Database.Database;
  db: BetterSQLite3Database<typeof schema>;
} {
  mkdirSync(dirname(filePath), { recursive: true });
  const sqlite = new Database(filePath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('busy_timeout = 5000');
  sqlite.pragma('synchronous = NORMAL');
  return { sqlite, db: drizzle(sqlite, { schema }) };
}

export class DatabaseHandle {
  sqlite: Database.Database;
  db: BetterSQLite3Database<typeof schema>;

  constructor(readonly filePath: string) {
    const opened = openSqlite(filePath);
    this.sqlite = opened.sqlite;
    this.db = opened.db;
  }

  close(): void {
    this.sqlite.close();
  }

  replaceDatabaseFile(sourcePath: string): void {
    this.sqlite.close();
    rmSync(`${this.filePath}-wal`, { force: true });
    rmSync(`${this.filePath}-shm`, { force: true });
    copyFileSync(sourcePath, this.filePath);
    const opened = openSqlite(this.filePath);
    this.sqlite = opened.sqlite;
    this.db = opened.db;
  }
}
