import { z } from "zod";

const money = z.number().min(0).max(1_000_000_000).nullable().optional();

// ---------- Debate ----------
export const PurchaseSchema = z
    .object({
        item: z.string().trim().min(1).max(200),
        price: z.number().positive().max(1_000_000_000),
        purpose: z.string().trim().min(1).max(600),
        payment: z.enum(["cash", "installment"]),
        monthly: z.number().positive().nullable().optional(),
        months: z.number().int().positive().max(120).nullable().optional(),
        income: money,
        savings: money,
        expenses: money,
    })
    .refine((p) => p.payment === "cash" || (!!p.monthly && !!p.months), {
        message: "Installment needs both monthly and months",
        path: ["monthly"],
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

// ---------- Screenshot extraction ----------
// ~5 MB of image data is about 6.7 million base64 characters.
export const MAX_IMAGE_BASE64 = 7_000_000;

export const ExtractRequestSchema = z.object({
    imageBase64: z.string().min(100).max(MAX_IMAGE_BASE64),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});
export type ExtractRequest = z.infer<typeof ExtractRequestSchema>;

// What the AI may return. Every field except name can be missing.
export const AiExtractionSchema = z.object({
    items: z
        .array(
            z.object({
                name: z.string().min(1),
                category: z.string().nullable().optional(),
                price: z.number().min(0).nullable().optional(),
                quantity: z.number().int().positive().nullable().optional(),
                notes: z.string().nullable().optional(),
            })
        )
        .max(50),
});

// What the app receives after cleaning.
export type ExtractedItem = {
    name: string;
    category: string | null;
    price: number | null;
    quantity: number | null;
    notes: string | null;
};
export type ExtractResult = { items: ExtractedItem[]; warnings: string[] };
