import type { SQLiteDatabase } from "expo-sqlite";

const SCHEMA_VERSION = 5;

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

  if (current < 3) {
    // Past decisions. created_at is milliseconds since 1970. outcome stays empty until the
    // user says what happened: 'bought', 'skipped' or 'waiting'. worth_it is 1, 0 or empty.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS decision (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at INTEGER NOT NULL,
        item TEXT NOT NULL,
        price_centavos INTEGER NOT NULL,
        payment TEXT NOT NULL,
        verdict TEXT NOT NULL,
        confidence TEXT,
        summary TEXT,
        outcome TEXT,
        worth_it INTEGER,
        outcome_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS decision_created_idx ON decision (created_at DESC);
    `);
  }

  if (current < 5) {
    // Income range for irregular earners (worst and best month).
    // It only adds a column if it is missing, so running it twice is safe.
    const cols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(profile)");
    const have = new Set(cols.map((c) => c.name));
    if (!have.has("income_low_centavos")) {
      await db.execAsync("ALTER TABLE profile ADD COLUMN income_low_centavos INTEGER");
    }
    if (!have.has("income_high_centavos")) {
      await db.execAsync("ALTER TABLE profile ADD COLUMN income_high_centavos INTEGER");
    }
  }

  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}