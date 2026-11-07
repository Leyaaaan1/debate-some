import type { SQLiteDatabase } from "expo-sqlite";
import type { Purchase } from "@/types";
import { fromCentavos, toCentavos } from "./money";

export type DecisionVerdict = "BUY" | "WAIT" | "DONT_BUY";
export type DecisionOutcome = "bought" | "skipped" | "waiting";

// What the server accepts in `memory` (it matches MemorySchema on the server).
export type MemoryItem = {
    item: string;
    price: number;
    verdict: DecisionVerdict;
    daysAgo: number;
    outcome: DecisionOutcome | null;
    worthIt: boolean | null;
};
export type DecisionMemory = { recent: MemoryItem[] };

// The purchase the debate screen keeps: the usual fields plus the history.
export type PurchaseWithMemory = Purchase & { memory?: DecisionMemory | null };

type DecisionRow = {
    id: number;
    created_at: number;
    item: string;
    price_centavos: number;
    verdict: string;
    outcome: string | null;
    worth_it: number | null;
};

const DAY_MS = 86_400_000;
const MEMORY_SIZE = 10; // the server accepts at most 10
const MAX_ITEM_LENGTH = 60; // the server accepts at most 60 characters

const isVerdict = (v: unknown): v is DecisionVerdict => v === "BUY" || v === "WAIT" || v === "DONT_BUY";
const isOutcome = (v: unknown): v is DecisionOutcome => v === "bought" || v === "skipped" || v === "waiting";
const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

// Saves the verdict the user saw. `verdict` is read carefully on purpose, so a change to
// the verdict type can never crash the screen. Returns the new row id, or null if nothing was saved.
export async function saveDebateResult(
    db: SQLiteDatabase,
    purchase: { item: string; price: number; payment: string },
    verdict: unknown,
    now: number = Date.now()
): Promise<number | null> {
    const v = verdict as { verdict?: unknown; confidence?: unknown; summary?: unknown } | null;
    if (!v || !isVerdict(v.verdict)) return null;
    if (!purchase.item.trim() || !Number.isFinite(purchase.price)) return null;

    const result = await db.runAsync(
        `INSERT INTO decision (created_at, item, price_centavos, payment, verdict, confidence, summary)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            now,
            purchase.item.trim(),
            toCentavos(purchase.price),
            purchase.payment,
            v.verdict,
            text(v.confidence),
            text(v.summary),
        ]
    );
    return result.lastInsertRowId;
}

// The last 10 decisions, newest first, in the shape the server expects.
// Returns null when there is no history yet, so nothing extra is sent.
export async function loadMemory(db: SQLiteDatabase, now: number = Date.now()): Promise<DecisionMemory | null> {
    const rows = await db.getAllAsync<DecisionRow>(
        `SELECT id, created_at, item, price_centavos, verdict, outcome, worth_it
         FROM decision ORDER BY created_at DESC, id DESC LIMIT ?`,
        [MEMORY_SIZE]
    );

    const recent: MemoryItem[] = [];
    for (const r of rows) {
        const item = r.item.trim().slice(0, MAX_ITEM_LENGTH).trim();
        if (!item || !isVerdict(r.verdict)) continue;
        recent.push({
            item,
            price: fromCentavos(r.price_centavos),
            verdict: r.verdict,
            daysAgo: Math.max(0, Math.floor((now - r.created_at) / DAY_MS)),
            outcome: isOutcome(r.outcome) ? r.outcome : null,
            worthIt: r.worth_it == null ? null : r.worth_it === 1,
        });
    }
    return recent.length ? { recent } : null;
}

// For the "did you buy it?" card later. Not used yet.
export async function setOutcome(
    db: SQLiteDatabase,
    id: number,
    outcome: DecisionOutcome,
    worthIt: boolean | null,
    now: number = Date.now()
): Promise<void> {
    await db.runAsync("UPDATE decision SET outcome = ?, worth_it = ?, outcome_at = ? WHERE id = ?", [
        outcome,
        worthIt === null ? null : worthIt ? 1 : 0,
        now,
        id,
    ]);
}