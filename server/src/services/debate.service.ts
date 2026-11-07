import { createHash } from "node:crypto";
import { createCache } from "../lib/cache";
import { askJson } from "./ai-json";
import { runAgent } from "./run-agent";
import { runJudge } from "./judge.service";
import { advocateChain, skepticChain } from "../chains";
import type { Purchase } from "../schemas";
import { buildFacts } from "./finance.service";

type Agent = "advocate" | "skeptic";
type Message = { id: string; agent: Agent; stage: "opening" | "rebuttal"; text: string };

async function compute(purchase: Purchase) {
    const facts = buildFacts(purchase);

    const openingPrompt = `Facts about the purchase:\n\n${facts}\n\nWrite your opening argument.`;
    const [advOpen, skpOpen] = await Promise.all([
        runAgent(advocateChain, openingPrompt),
        runAgent(skepticChain, openingPrompt),
    ]);

    const rebuttalPrompt = (mine: string, theirs: string) =>
        `Facts about the purchase:\n\n${facts}\n\nYour opening argument was:\n"${mine}"\n\nThe other adviser said:\n"${theirs}"\n\nWrite your rebuttal. Answer their strongest point directly. Do not repeat your opening.`;
    const [advReb, skpReb] = await Promise.all([
        runAgent(advocateChain, rebuttalPrompt(advOpen.text, skpOpen.text)),
        runAgent(skepticChain, rebuttalPrompt(skpOpen.text, advOpen.text)),
    ]);

    const messages: Message[] = [
        { id: "a1", agent: "advocate", stage: "opening", text: advOpen.text },
        { id: "s1", agent: "skeptic", stage: "opening", text: skpOpen.text },
        { id: "a2", agent: "advocate", stage: "rebuttal", text: advReb.text },
        { id: "s2", agent: "skeptic", stage: "rebuttal", text: skpReb.text },
    ];

    // The judge sees the facts and the whole debate.
    const transcript = messages
        .map((m) => `${m.agent === "advocate" ? "Advocate" : "Skeptic"} (${m.stage}): ${m.text}`)
        .join("\n\n");
    const verdict = await runJudge(
        purchase,
        `The debate:\n\n${transcript}\n\nGive your verdict.`
    );
    return {
        messages,
        verdict: {
            ...verdict,
            reasonsFor: verdict.reasonsFor.slice(0, 3),
            reasonsAgainst: verdict.reasonsAgainst.slice(0, 3),
        },
    };
}

export type DebateResult = Awaited<ReturnType<typeof compute>>;

// Same purchase within 5 minutes = same result, no extra Gemini calls.
const cache = createCache<DebateResult>(50, 5 * 60_000);

export function runDebate(purchase: Purchase): Promise<DebateResult> {
    const key = createHash("sha256").update(JSON.stringify(purchase)).digest("hex");
    return cache(key, () => compute(purchase));
}