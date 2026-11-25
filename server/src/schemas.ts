import { z } from "zod";

const money = z.number().min(0).max(1_000_000_000).nullable().optional();
const dayOfMonth = z.number().int().min(1).max(31);

// The user's own past decisions, sent by the app from the phone's database.
// It is context for the advisers. It is never used to change a verdict limit.
const MemoryItemSchema = z.object({
    item: z.string().trim().min(1).max(60),
    price: z.number().min(0).max(1_000_000_000),
    verdict: z.enum(["BUY", "WAIT", "DONT_BUY"]),
    daysAgo: z.number().int().min(0).max(3650),
    outcome: z.enum(["bought", "skipped", "waiting"]).nullable().optional(),
    worthIt: z.boolean().nullable().optional(),
});
export const MemorySchema = z.object({ recent: z.array(MemoryItemSchema).max(10) });

export const PurchaseSchema = z
    .object({
        item: z.string().trim().min(1).max(200),
        price: z.number().positive().max(1_000_000_000),
        purpose: z.string().trim().min(1).max(600),
        payment: z.enum(["cash", "installment"]),
        monthly: z.number().positive().nullable().optional(),
        months: z.number().int().positive().max(120).nullable().optional(),
        income: money,
        incomeLow: money,
        incomeHigh: money,
        savings: money,
        expenses: money,
        emergencyFund: money,
        payFrequency: z.enum(["monthly", "semi_monthly", "weekly", "irregular"]).nullable().optional(),
        payDays: z.array(dayOfMonth).max(2).nullable().optional(),
        installmentDueDay: dayOfMonth.nullable().optional(),
        memory: MemorySchema.nullable().optional(),
    })
    .refine((p) => p.payment === "cash" || (!!p.monthly && !!p.months), {
        message: "Installment needs both monthly and months",
        path: ["monthly"],
    });
export type Purchase = z.infer<typeof PurchaseSchema>;

export const ArgumentSchema = z.object({
    text: z
        .string()
        .min(1)
        .describe("One short chat message, max 35 words, plain text, no double quotes or line breaks."),
});
export const VerdictSchema = z.object({
    verdict: z.enum(["BUY", "WAIT", "DONT_BUY"]),
    confidence: z.enum(["low", "medium", "high"]),
    summary: z.string().describe("1 to 2 short spoken sentences, max 30 words. Name the single deciding factor."),
    reasonsFor: z.array(z.string()).describe("0 to 2 items, each max 8 words."),
    reasonsAgainst: z.array(z.string()).describe("0 to 2 items, each max 8 words."),
    missingInfo: z.array(z.string()).describe("0 to 2 items, each max 8 words."),
    wouldChangeIf: z.string().describe("One conditional sentence, max 15 words."),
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

// ---------- Chat turns (the user jumps into the debate) ----------
const HistoryItemSchema = z.object({
    role: z.enum(["user", "advocate", "skeptic"]),
    text: z.string().max(600),
});

// 4 starting messages + 3 per turn (user, advocate, skeptic), for up to 4 turns, is 16.
const HistorySchema = z.array(HistoryItemSchema).max(20);

export const TurnSchema = z.object({
    purchase: PurchaseSchema,
    history: HistorySchema,
    userMessage: z.string().trim().min(1).max(300),
});

// Final verdict after chatting: same as a turn, but with no new user message.
export const VerdictRequestSchema = z.object({
    purchase: PurchaseSchema,
    history: HistorySchema,
});

export type TurnRequest = z.infer<typeof TurnSchema>;
export type VerdictRequest = z.infer<typeof VerdictRequestSchema>;

// What the app receives after cleaning.
export type ExtractedItem = {
    name: string;
    category: string | null;
    price: number | null;
    quantity: number | null;
    notes: string | null;
};
export type ExtractResult = { items: ExtractedItem[]; warnings: string[] };
