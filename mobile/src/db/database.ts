// Save as src/db/database.ts (replaces the old one)
import type { SQLiteDatabase } from "expo-sqlite";

// Bump this and add a new `if (current < N)` block whenever the tables change.
const SCHEMA_VERSION = 2;

// Passed to <SQLiteProvider onInit>. Runs once when the database opens.
export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  const current = row?.user_version ?? 0;
  if (current >= SCHEMA_VERSION) return;

  if (current < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS income (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source TEXT NOT NULL,
        amount_centavos INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS expense (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT,
        amount_centavos INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bill (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        amount_centavos INTEGER NOT NULL,
        due_day INTEGER
      );

      CREATE TABLE IF NOT EXISTS loan (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        lender TEXT,
        monthly_payment_centavos INTEGER NOT NULL,
        months_remaining INTEGER
      );

      -- One row only (id = 1): things that are not a list.
      CREATE TABLE IF NOT EXISTS profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        savings_centavos INTEGER
      );
    `);
  }

  if (current < 2) {
    // Emergency fund and pay schedule. pay_days is text like "15,30".
    await db.execAsync(`
      ALTER TABLE profile ADD COLUMN emergency_fund_centavos INTEGER;
      ALTER TABLE profile ADD COLUMN pay_frequency TEXT;
      ALTER TABLE profile ADD COLUMN pay_days TEXT;
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}