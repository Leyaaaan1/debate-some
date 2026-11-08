import { createHash } from "node:crypto";
import { buildFacts } from "./finance.service.js";
import { runAgent } from "./run-agent.js";
import { advocateChain, skepticChain } from "../chains/index.js";
import { runJudge } from "./judge.service.js";
import { createCache } from "../lib/cache.js";
async function compute(purchase) {
    const facts = buildFacts(purchase);
    const openingPrompt = `Facts about the purchase:\n\n${facts}\n\nWrite your opening argument.`;
    const [advOpen, skpOpen] = await Promise.all([
        runAgent(advocateChain, openingPrompt),
        runAgent(skepticChain, openingPrompt),
    ]);
    const rebuttalPrompt = (mine, theirs) => `Facts about the purchase:\n\n${facts}\n\nYour opening argument was:\n"${mine}"\n\nThe other adviser said:\n"${theirs}"\n\nWrite your rebuttal. Answer their strongest point directly. Do not repeat your opening.`;
    const [advReb, skpReb] = await Promise.all([
        runAgent(advocateChain, rebuttalPrompt(advOpen.text, skpOpen.text)),
        runAgent(skepticChain, rebuttalPrompt(skpOpen.text, advOpen.text)),
    ]);
    const messages = [
        { id: "a1", agent: "advocate", stage: "opening", text: advOpen.text },
        { id: "s1", agent: "skeptic", stage: "opening", text: skpOpen.text },
        { id: "a2", agent: "advocate", stage: "rebuttal", text: advReb.text },
        { id: "s2", agent: "skeptic", stage: "rebuttal", text: skpReb.text },
    ];
    // The judge sees the facts and the whole debate.
    const transcript = messages
        .map((m) => `${m.agent === "advocate" ? "Advocate" : "Skeptic"} (${m.stage}): ${m.text}`)
        .join("\n\n");
    const verdict = await runJudge(purchase, `The debate:\n\n${transcript}\n\nGive your verdict.`);
    return {
        messages,
        verdict: {
            ...verdict,
            reasonsFor: verdict.reasonsFor.slice(0, 3),
            reasonsAgainst: verdict.reasonsAgainst.slice(0, 3),
        },
    };
}
// Same purchase within 5 minutes = same result, no extra Gemini calls.
const cache = createCache(50, 5 * 60_000);
export function runDebate(purchase) {
    const key = createHash("sha256").update(JSON.stringify(purchase)).digest("hex");
    return cache(key, () => compute(purchase));
}
