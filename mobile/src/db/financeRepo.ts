import type { SQLiteDatabase } from "expo-sqlite";
import type {
  Bill,
  BillInput,
  Expense,
  ExpenseInput,
  Income,
  IncomeInput,
  Loan,
  LoanInput,
} from "@/types";
import { fromCentavos, toCentavos } from "./money";

export type FinanceData = {
  incomes: Income[];
  expenses: Expense[];
  bills: Bill[];
  loans: Loan[];
  savings: number | null;
};

export type FinanceInput = {
  incomes: IncomeInput[];
  expenses: ExpenseInput[];
  bills: BillInput[];
  loans: LoanInput[];
  savings: number | null;
};

type IncomeRow = { id: number; source: string; amount_centavos: number };
type ExpenseRow = { id: number; name: string; category: string | null; amount_centavos: number };
type BillRow = { id: number; name: string; amount_centavos: number; due_day: number | null };
type LoanRow = {
  id: number;
  name: string;
  lender: string | null;
  monthly_payment_centavos: number;
  months_remaining: number | null;
};
type ProfileRow = { savings_centavos: number | null };

export async function loadFinance(db: SQLiteDatabase): Promise<FinanceData> {
  const incomes = await db.getAllAsync<IncomeRow>(
    "SELECT id, source, amount_centavos FROM income ORDER BY id"
  );
  const expenses = await db.getAllAsync<ExpenseRow>(
    "SELECT id, name, category, amount_centavos FROM expense ORDER BY id"
  );
  const bills = await db.getAllAsync<BillRow>(
    "SELECT id, name, amount_centavos, due_day FROM bill ORDER BY id"
  );
  const loans = await db.getAllAsync<LoanRow>(
    "SELECT id, name, lender, monthly_payment_centavos, months_remaining FROM loan ORDER BY id"
  );
  const profile = await db.getFirstAsync<ProfileRow>(
    "SELECT savings_centavos FROM profile WHERE id = 1"
  );

  return {
    incomes: incomes.map((r) => ({
      id: r.id,
      source: r.source,
      amount: fromCentavos(r.amount_centavos),
    })),
    expenses: expenses.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      amount: fromCentavos(r.amount_centavos),
    })),
    bills: bills.map((r) => ({
      id: r.id,
      name: r.name,
      amount: fromCentavos(r.amount_centavos),
      dueDay: r.due_day,
    })),
    loans: loans.map((r) => ({
      id: r.id,
      name: r.name,
      lender: r.lender,
      monthlyPayment: fromCentavos(r.monthly_payment_centavos),
      monthsRemaining: r.months_remaining,
    })),
    savings: profile?.savings_centavos == null ? null : fromCentavos(profile.savings_centavos),
  };
}

// Replaces everything in one transaction: either all of it saves or none of it.
export async function saveFinance(db: SQLiteDatabase, data: FinanceInput): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM income");
    await db.runAsync("DELETE FROM expense");
    await db.runAsync("DELETE FROM bill");
    await db.runAsync("DELETE FROM loan");

    for (const i of data.incomes) {
      await db.runAsync("INSERT INTO income (source, amount_centavos) VALUES (?, ?)", [
        i.source,
        toCentavos(i.amount),
      ]);
    }
    for (const e of data.expenses) {
      await db.runAsync("INSERT INTO expense (name, category, amount_centavos) VALUES (?, ?, ?)", [
        e.name,
        e.category,
        toCentavos(e.amount),
      ]);
    }
    for (const b of data.bills) {
      await db.runAsync("INSERT INTO bill (name, amount_centavos, due_day) VALUES (?, ?, ?)", [
        b.name,
        toCentavos(b.amount),
        b.dueDay,
      ]);
    }
    for (const l of data.loans) {
      await db.runAsync(
        "INSERT INTO loan (name, lender, monthly_payment_centavos, months_remaining) VALUES (?, ?, ?, ?)",
        [l.name, l.lender, toCentavos(l.monthlyPayment), l.monthsRemaining]
      );
    }

    await db.runAsync(
      `INSERT INTO profile (id, savings_centavos) VALUES (1, ?)
       ON CONFLICT(id) DO UPDATE SET savings_centavos = excluded.savings_centavos`,
      [data.savings === null ? null : toCentavos(data.savings)]
    );
  });
}
