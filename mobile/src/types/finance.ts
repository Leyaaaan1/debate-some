// Money in these types is in pesos. SQLite stores integer centavos (see db/money.ts).
export type RecordKind = "income" | "expense" | "bill" | "loan";

export type Income = { id: number; source: string; amount: number };
export type IncomeInput = Omit<Income, "id">;

export type Expense = { id: number; name: string; category: string | null; amount: number };
export type ExpenseInput = Omit<Expense, "id">;

export type Bill = { id: number; name: string; amount: number; dueDay: number | null };
export type BillInput = Omit<Bill, "id">;

export type Loan = {
  id: number;
  name: string;
  lender: string | null;
  monthlyPayment: number;
  monthsRemaining: number | null;
};
export type LoanInput = Omit<Loan, "id">;

export type FinanceSummary = {
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyBills: number;
  monthlyLoans: number;
  monthlyObligations: number; // expenses + bills + loan payments
  leftover: number; // income - obligations
  savings: number | null;
  hasIncome: boolean;
  hasObligations: boolean;
};
