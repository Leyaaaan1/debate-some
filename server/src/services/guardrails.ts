// No AI here, so they are easy to test.

import type { z } from "zod";
import type { Purchase, VerdictSchema } from "../schemas.js";
import { analyze, type Verdict, type Confidence } from "./finance.engine.js";

export type VerdictResult = z.infer<typeof VerdictSchema>;

const VERDICT_RANK: Record<Verdict, number> = { BUY: 0, WAIT: 1, DONT_BUY: 2 };
const CONFIDENCE_RANK: Record<Confidence, number> = { low: 0, medium: 1, high: 2 };

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Rule breaks that are worth asking the Judge to redo.
// Right now: a verdict softer than the numbers allow.
export function findProblems(p: Purchase, v: VerdictResult): string[] {
    const a = analyze(p);
    if (VERDICT_RANK[v.verdict] >= VERDICT_RANK[a.verdictLimit]) return [];
    const why = a.reasons.map((r) => r.text).join("; ");
    return [`The verdict limit is ${a.verdictLimit} (${why}), so ${v.verdict} is not allowed.`];
}

// The last safety net. Always returns an answer that follows the app's limits.
export function enforce(p: Purchase, v: VerdictResult): { result: VerdictResult; changes: string[] } {
    const a = analyze(p);
    const result: VerdictResult = { ...v };
    const changes: string[] = [];

    // 1. The verdict can never be softer than the numbers allow.
    if (VERDICT_RANK[result.verdict] < VERDICT_RANK[a.verdictLimit]) {
        changes.push(`verdict ${result.verdict} -> ${a.verdictLimit}`);
        result.verdict = a.verdictLimit;
        // The Judge's sentence argued for the old verdict, so replace it with the app's reason.
        if (a.reasons.length) result.summary = `${a.reasons[0].text}.`;
    }

    // 2. The confidence can never be higher than what we actually know.
    if (CONFIDENCE_RANK[result.confidence] > CONFIDENCE_RANK[a.confidenceLimit]) {
        changes.push(`confidence ${result.confidence} -> ${a.confidenceLimit}`);
        result.confidence = a.confidenceLimit;
    }

    // 3. If something is unknown, the user should be told what.
    if (a.missing.length > 0 && result.missingInfo.length === 0) {
        changes.push("missingInfo filled");
        result.missingInfo = a.missing.slice(0, 2).map(capitalize);
    }

    return { result, changes };
}