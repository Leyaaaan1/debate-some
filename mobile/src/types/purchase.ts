export type PaymentType = "cash" | "installment";

// Must match PurchaseSchema on the server.
export type Purchase = {
  item: string;
  price: number;
  purpose: string;
  payment: PaymentType;
  monthly?: number | null;
  months?: number | null;
  income?: number | null;
  savings?: number | null;
  expenses?: number | null;
};
