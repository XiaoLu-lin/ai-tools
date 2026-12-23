import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { DB } from "./client.js";

const MIGRATIONS_DIR = fileURLToPath(new URL("../../migrations", import.meta.url));
const FILE_PATTERN = /^(\d+)[_-](.+)\.sql$/;

interface MigrationFile {
  version: number;
  name: string;
  file: string;
}

export function listMigrationFiles(dir: string = MIGRATIONS_DIR): MigrationFile[] {
  const files: MigrationFile[] = [];
  for (const file of readdirSync(dir)) {
    const matched = FILE_PATTERN.exec(file);
    if (!matched) continue;
    files.push({ version: Number(matched[1]), name: matched[2]!, file });
  }
  return files.sort((a, b) => a.version - b.version);
}

export function migrate(db: DB, dir: string = MIGRATIONS_DIR): number[] {
  db.exec(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    )`
  );

  const applied = new Set(
    (db.prepare("SELECT version FROM schema_migrations").all() as { version: number }[]).map(
      (row) => row.version
    )
  );
  const appliedNow: number[] = [];

  for (const migration of listMigrationFiles(dir)) {
    if (applied.has(migration.version)) continue;
    const sql = readFileSync(join(dir, migration.file), "utf8");
    const run = db.transaction(() => {
      db.exec(sql);
      db.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)").run(
        migration.version,
        migration.name,
        new Date().toISOString()
      );
    });
    run();
    appliedNow.push(migration.version);
  }

  return appliedNow;
}
