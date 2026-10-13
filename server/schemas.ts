import { z } from "zod";

const money = z.number().min(0).nullable().optional();

export const PurchaseSchema = z.object({
    item: z.string().trim().min(1).max(200),
    price: z.number().positive(),
    purpose: z.string().trim().min(1).max(600),
    payment: z.enum(["cash", "installment"]),
    monthly: z.number().positive().nullable().optional(),
    months: z.number().positive().nullable().optional(),
    income: money,
    savings: money,
    expenses: money,
});
export type Purchase = z.infer<typeof PurchaseSchema>;

export const ArgumentSchema = z.object({ text: z.string().min(1) });

export const VerdictSchema = z.object({
    verdict: z.enum(["BUY", "WAIT", "DONT_BUY"]),
    confidence: z.enum(["low", "medium", "high"]),
    summary: z.string(),
    reasonsFor: z.array(z.string()),
    reasonsAgainst: z.array(z.string()),
    missingInfo: z.array(z.string()),
    wouldChangeIf: z.string(),
});