
import type { Purchase } from "../schemas.js";
import { peso } from "./finance.engine.js";

type Memory = NonNullable<Purchase["memory"]>;
type PastItem = Memory["recent"][number];

const MAX_SENT = 10; // must match .max(10) in MemorySchema
const MAX_LISTED = 5; // how many past decisions are written out
const WINDOW_DAYS = 30;

// Item names are typed by the user, so keep them to one short, harmless line.
const oneLine = (s: string) => s.replace(/\s+/g, " ").replace(/"/g, "'").trim().slice(0, 60);

const when = (days: number) => (days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`);

const outcomeText = (m: PastItem): string => {
    if (m.outcome === "bought") {
        if (m.worthIt === true) return ", the user bought it and said it was worth it";
        if (m.worthIt === false) return ", the user bought it and said it was not worth it";
        return ", the user bought it";
    }
    if (m.outcome === "skipped") return ", the user did not buy it";
    if (m.outcome === "waiting") return ", the user was still waiting";
    return ""; // unknown: say nothing, never guess
};

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const sameItem = (a: string, b: string) => {
    const x = norm(a);
    const y = norm(b);
    if (!x || !y) return false;
    return x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)));
};

export function describeMemory(memory: Purchase["memory"], currentItem: string): string[] {
    const recent = [...(memory?.recent ?? [])].sort((a, b) => a.daysAgo - b.daysAgo);
    if (recent.length === 0) return [];

    const lines: string[] = [
        "Past decisions in this app (from the user's own history on their phone, not verified):",
    ];
    for (const m of recent.slice(0, MAX_LISTED)) {
        lines.push(`- ${when(m.daysAgo)}: ${oneLine(m.item)}, ${peso(m.price)}, the verdict was ${m.verdict}${outcomeText(m)}`);
    }

    // How many purchase questions in the last 30 days. If the list is full and still
    // inside the window, there may be more, so say "at least".
    const inWindow = recent.filter((m) => m.daysAgo <= WINDOW_DAYS);
    const maybeMore = recent.length >= MAX_SENT && inWindow.length === recent.length;
    lines.push(`Purchase questions the user asked in the last ${WINDOW_DAYS} days: ${maybeMore ? "at least " : ""}${inWindow.length}`);

    const boughtAnyway = inWindow.filter((m) => m.outcome === "bought" && m.verdict !== "BUY").length;
    if (boughtAnyway > 0) {
        lines.push(`Times in the last ${WINDOW_DAYS} days the user bought something after a WAIT or DONT_BUY verdict: ${boughtAnyway}`);
    }

    const same = recent.find((m) => sameItem(m.item, currentItem));
    if (same) {
        lines.push(`The user asked about a similar item before: ${when(same.daysAgo)}, the verdict was ${same.verdict}${outcomeText(same)}`);
    }

    return lines;
}