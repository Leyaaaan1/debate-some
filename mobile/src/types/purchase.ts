// Save as src/types/purchase.ts (replaces the old one)
// Save as src/types/purchase.ts (replaces the old one)
export type PaymentType = "cash" | "installment";
export type PayFrequency = "monthly" | "semi_monthly" | "weekly" | "irregular";

// Must match PurchaseSchema on the server.
export type Purchase = {
  item: string;
  price: number;
  purpose: string;
  payment: PaymentType;
  monthly?: number | null;
  months?: number | null;
  income?: number | null;
  incomeLow?: number | null;
  incomeHigh?: number | null;
  savings?: number | null;
  expenses?: number | null;
  emergencyFund?: number | null;
  payFrequency?: PayFrequency | null;
  payDays?: number[] | null;
  installmentDueDay?: number | null;
};