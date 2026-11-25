import type { SQLiteDatabase } from "expo-sqlite";
import { loadFinance } from "@/db/financeRepo";
import { loadProfile } from "@/db/profileRepo";
import type { PayFrequency } from "@/types";

export type FinanceSnapshot = {
    income: number | null; // total per month
    expenses: number | null; // expenses + bills + loan payments per month
    savings: number | null;
    emergencyFund: number | null;
    payFrequency: PayFrequency | null;
    payDays: number[] | null;
    incomeLow: number | null; // only when the pay schedule is "It varies"
    incomeHigh: number | null;
};

export async function loadFinanceSnapshot(db: SQLiteDatabase): Promise<FinanceSnapshot> {
    const finance = await loadFinance(db);
    const profile = await loadProfile(db);

    const income = finance.incomes.reduce((s, i) => s + i.amount, 0);
    const obligations =
        finance.expenses.reduce((s, e) => s + e.amount, 0) +
        finance.bills.reduce((s, b) => s + b.amount, 0) +
        finance.loans.reduce((s, l) => s + l.monthlyPayment, 0);

    return {
        income: income > 0 ? income : null,
        expenses: obligations > 0 ? obligations : null,
        savings: finance.savings,
        emergencyFund: profile.emergencyFund,
        payFrequency: profile.payFrequency,
        payDays: profile.payDays.length ? profile.payDays : null,
        incomeLow: profile.payFrequency === "irregular" ? profile.incomeLow : null,
        incomeHigh: profile.payFrequency === "irregular" ? profile.incomeHigh : null,
    };
}