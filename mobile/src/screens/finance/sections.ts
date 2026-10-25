// Describes the four lists on the finance screen. The screen draws whatever is
// listed here, so adding a field means adding a line, not a new component.
export type SectionId = "income" | "expense" | "bill" | "loan";

export type FieldDef = {
  key: string;
  label: string;
  placeholder?: string;
  kind: "text" | "money" | "integer";
  required?: boolean;
};

export type SectionDef = {
  id: SectionId;
  title: string;
  itemName: string; // "Income 1", "Bill 2", ...
  hint: string;
  fields: FieldDef[];
};

export const SECTIONS: SectionDef[] = [
  {
    id: "income",
    title: "Money coming in",
    itemName: "Income",
    hint: "Salary, allowance, side income: anything you receive each month.",
    fields: [
      { key: "source", label: "Source", placeholder: "e.g. Salary", kind: "text", required: true },
      { key: "amount", label: "Amount per month (₱)", placeholder: "0", kind: "money", required: true },
    ],
  },
  {
    id: "expense",
    title: "Regular expenses",
    itemName: "Expense",
    hint: "Food, transport, load, and other things you spend on every month.",
    fields: [
      { key: "name", label: "What for", placeholder: "e.g. Food", kind: "text", required: true },
      { key: "category", label: "Category", placeholder: "e.g. Groceries", kind: "text" },
      { key: "amount", label: "Amount per month (₱)", placeholder: "0", kind: "money", required: true },
    ],
  },
  {
    id: "bill",
    title: "Bills",
    itemName: "Bill",
    hint: "Rent, electricity, water, internet, and other fixed monthly bills.",
    fields: [
      { key: "name", label: "Bill", placeholder: "e.g. Electricity", kind: "text", required: true },
      { key: "amount", label: "Amount per month (₱)", placeholder: "0", kind: "money", required: true },
      { key: "dueDay", label: "Due day of the month (1 to 31)", placeholder: "e.g. 15", kind: "integer" },
    ],
  },
  {
    id: "loan",
    title: "Loans and installments",
    itemName: "Loan",
    hint: "Money you still owe, including buy-now-pay-later plans.",
    fields: [
      { key: "name", label: "Loan", placeholder: "e.g. Phone installment", kind: "text", required: true },
      { key: "lender", label: "Lender", placeholder: "e.g. Home Credit", kind: "text" },
      { key: "monthlyPayment", label: "Payment per month (₱)", placeholder: "0", kind: "money", required: true },
      { key: "monthsRemaining", label: "Months left", placeholder: "e.g. 6", kind: "integer" },
    ],
  },
];
