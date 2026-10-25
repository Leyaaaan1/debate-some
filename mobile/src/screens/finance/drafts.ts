import type { FinanceData, FinanceInput } from "../../db/financeRepo";
import type { FinanceSummary } from "../../types";
import { summarizeTotals } from "../../utils/finance";
import { parseInteger, parseMoney } from "../../utils/numbers";
import type { SectionId } from "./sections";

// A "draft" is what the user is typing: every value is still a string.
// fromDraftState() turns it into real numbers (or says what is wrong).
export type DraftRow = { key: string; values: Record<string, string> };
export type DraftState = { rows: Record<SectionId, DraftRow[]>; savings: string };

let counter = 0;
const newKey = () => `row-${Date.now()}-${counter++}`;

export const emptyRow = (): DraftRow => ({ key: newKey(), values: {} });

// Income starts with one blank row so the form never looks empty.
export const emptyDraft = (): DraftState => ({
  rows: { income: [emptyRow()], expense: [], bill: [], loan: [] },
  savings: "",
});

const asText = (v: string | number | null | undefined) => (v == null ? "" : String(v));
const row = (values: Record<string, string>): DraftRow => ({ key: newKey(), values });

export function toDraftState(data: FinanceData): DraftState {
  const draft: DraftState = {
    rows: {
      income: data.incomes.map((i) => row({ source: i.source, amount: asText(i.amount) })),
      expense: data.expenses.map((e) =>
        row({ name: e.name, category: asText(e.category), amount: asText(e.amount) })
      ),
      bill: data.bills.map((b) =>
        row({ name: b.name, amount: asText(b.amount), dueDay: asText(b.dueDay) })
      ),
      loan: data.loans.map((l) =>
        row({
          name: l.name,
          lender: asText(l.lender),
          monthlyPayment: asText(l.monthlyPayment),
          monthsRemaining: asText(l.monthsRemaining),
        })
      ),
    },
    savings: asText(data.savings),
  };
  if (draft.rows.income.length === 0) draft.rows.income = [emptyRow()];
  return draft;
}

// ---------- draft -> real numbers ----------
// The helpers below throw a plain Error with a message for the user.
// fromDraftState catches it and returns it as { ok: false }.

const get = (r: DraftRow, key: string) => (r.values[key] ?? "").trim();
const isUsed = (r: DraftRow) => Object.values(r.values).some((v) => v.trim() !== "");

function requireText(r: DraftRow, key: string, label: string, where: string): string {
  const value = get(r, key);
  if (!value) throw new Error(`${where}: ${label} is required.`);
  return value;
}

function optionalText(r: DraftRow, key: string): string | null {
  const value = get(r, key);
  return value === "" ? null : value;
}

function requireMoney(r: DraftRow, key: string, label: string, where: string): number {
  const raw = get(r, key);
  if (!raw) throw new Error(`${where}: ${label} is required.`);
  const value = parseMoney(raw);
  if (value === null) throw new Error(`${where}: ${label} must be a number.`);
  return value;
}

function optionalInteger(
  r: DraftRow,
  key: string,
  label: string,
  where: string,
  min: number,
  max: number
): number | null {
  const raw = get(r, key);
  if (!raw) return null;
  const value = parseInteger(raw);
  if (value === null || value < min || value > max) {
    throw new Error(`${where}: ${label} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

export type DraftResult = { ok: true; value: FinanceInput } | { ok: false; error: string };

export function fromDraftState(draft: DraftState): DraftResult {
  // Blank rows are ignored; a row with anything typed in it must be complete.
  const each = <T>(id: SectionId, name: string, build: (r: DraftRow, where: string) => T): T[] =>
    draft.rows[id].flatMap((r, i) => (isUsed(r) ? [build(r, `${name} ${i + 1}`)] : []));

  try {
    const savingsText = draft.savings.trim();
    let savings: number | null = null;
    if (savingsText !== "") {
      savings = parseMoney(savingsText);
      if (savings === null) throw new Error("Savings must be a number.");
    }

    const value: FinanceInput = {
      incomes: each("income", "Income", (r, w) => ({
        source: requireText(r, "source", "source", w),
        amount: requireMoney(r, "amount", "amount", w),
      })),
      expenses: each("expense", "Expense", (r, w) => ({
        name: requireText(r, "name", "name", w),
        category: optionalText(r, "category"),
        amount: requireMoney(r, "amount", "amount", w),
      })),
      bills: each("bill", "Bill", (r, w) => ({
        name: requireText(r, "name", "name", w),
        amount: requireMoney(r, "amount", "amount", w),
        dueDay: optionalInteger(r, "dueDay", "due day", w, 1, 31),
      })),
      loans: each("loan", "Loan", (r, w) => ({
        name: requireText(r, "name", "name", w),
        lender: optionalText(r, "lender"),
        monthlyPayment: requireMoney(r, "monthlyPayment", "monthly payment", w),
        monthsRemaining: optionalInteger(r, "monthsRemaining", "months left", w, 1, 600),
      })),
      savings,
    };
    return { ok: true, value };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Please check your entries." };
  }
}

// Live totals while typing. Anything that is not a number yet counts as 0.
export function previewSummary(draft: DraftState): FinanceSummary {
  const total = (id: SectionId, key: string) =>
    draft.rows[id].reduce((sum, r) => sum + (parseMoney(r.values[key] ?? "") ?? 0), 0);
  const savingsText = draft.savings.trim();
  return summarizeTotals({
    income: total("income", "amount"),
    expenses: total("expense", "amount"),
    bills: total("bill", "amount"),
    loans: total("loan", "monthlyPayment"),
    savings: savingsText === "" ? null : parseMoney(savingsText),
  });
}
