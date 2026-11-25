import type { Purchase } from "../schemas.js";

const RUNS = 5000;

// Small seeded random generator. The same inputs always give the same answer,
// so the verdict limit never changes between two calls for one purchase.
function mulberry32(seed: number) {
    let a = seed | 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// A random income between the worst and best month, most likely near the usual one.
function triangular(u: number, min: number, mode: number, max: number) {
    if (max <= min) return mode;
    const c = (mode - min) / (max - min);
    return u < c
        ? min + Math.sqrt(u * (max - min) * (mode - min))
        : max - Math.sqrt((1 - u) * (max - min) * (max - mode));
}

// Share of imagined months (0 to 1) where income covers bills plus the installment.
// Returns null when the user did not give an income range.
export function simulateCoverage(p: Purchase): number | null {
    const { income, expenses, incomeLow, incomeHigh, monthly } = p;
    if (p.payment !== "installment" || !monthly) return null;
    if (income == null || expenses == null || incomeLow == null || incomeHigh == null) return null;
    if (!(incomeLow > 0 && incomeLow <= income && income <= incomeHigh)) return null;

    const need = expenses + monthly;
    const rand = mulberry32(
        Math.round(income + incomeLow * 3 + incomeHigh * 7 + expenses * 11 + monthly * 13)
    );
    let ok = 0;
    for (let i = 0; i < RUNS; i++) {
        if (triangular(rand(), incomeLow, income, incomeHigh) >= need) ok++;
    }
    return ok / RUNS;
}