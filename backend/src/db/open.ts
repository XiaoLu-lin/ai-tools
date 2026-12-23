import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { DB } from "./client.js";

export function openDatabase(dbPath: string): DB {
  if (dbPath !== ":memory:") {
    const absolute = resolve(dbPath);
    mkdirSync(dirname(absolute), { recursive: true });
    dbPath = absolute;
  }
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.pragma("foreign_keys = ON");
  return db;
}
