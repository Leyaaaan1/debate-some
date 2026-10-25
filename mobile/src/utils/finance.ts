import type { FinanceSummary } from "../types";

const round2 = (n: number) => Math.round(n * 100) / 100;
const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

export type Totals = {
  income: number;
  expenses: number;
  bills: number;
  loans: number;
  savings: number | null;
};

export function summarizeTotals(t: Totals): FinanceSummary {
  const income = round2(t.income);
  const obligations = round2(t.expenses + t.bills + t.loans);
  return {
    monthlyIncome: income,
    monthlyExpenses: round2(t.expenses),
    monthlyBills: round2(t.bills),
    monthlyLoans: round2(t.loans),
    monthlyObligations: obligations,
    leftover: round2(income - obligations),
    savings: t.savings,
    hasIncome: income > 0,
    hasObligations: obligations > 0,
  };
}

// Works on saved data too, so the debate screen can reuse it later.
export function summarize(data: {
  incomes: { amount: number }[];
  expenses: { amount: number }[];
  bills: { amount: number }[];
  loans: { monthlyPayment: number }[];
  savings: number | null;
}): FinanceSummary {
  return summarizeTotals({
    income: sum(data.incomes.map((i) => i.amount)),
    expenses: sum(data.expenses.map((e) => e.amount)),
    bills: sum(data.bills.map((b) => b.amount)),
    loans: sum(data.loans.map((l) => l.monthlyPayment)),
    savings: data.savings,
  });
}
