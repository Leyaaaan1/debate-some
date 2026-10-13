import { z } from "zod";
import { generate } from "./gemini";
import { buildFacts } from "./finance";
import { ADVOCATE, SKEPTIC, JUDGE } from "./prompts";
import { ArgumentSchema, VerdictSchema, type Purchase } from "./schemas";

type Agent = "advocate" | "skeptic";
type Message = { id: string; agent: Agent; stage: "opening" | "rebuttal"; text: string };

// One AI call. Retries once only if the reply is not valid JSON.
async function ask<T>(prompt: string, system: string, schema: z.ZodType<T>): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
        const raw = await generate(prompt, { system, json: true });
        const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
        try {
            return schema.parse(JSON.parse(cleaned));
        } catch (err) {
            lastError = err;
        }
    }
    throw lastError;
}

export async function runDebate(purchase: Purchase) {
    const facts = buildFacts(purchase);

    // Round 1: each agent sees only the facts, not the other's answer.
    const openingPrompt = `Facts about the purchase:\n\n${facts}\n\nWrite your opening argument.`;
    const [advOpen, skpOpen] = await Promise.all([
        ask(openingPrompt, ADVOCATE, ArgumentSchema),
        ask(openingPrompt, SKEPTIC, ArgumentSchema),
    ]);

    // Round 2: each agent answers the other's strongest point.
    const rebuttalPrompt = (mine: string, theirs: string) =>
        `Facts about the purchase:\n\n${facts}\n\nYour opening argument was:\n"${mine}"\n\nThe other adviser said:\n"${theirs}"\n\nWrite your rebuttal. Answer their strongest point directly. Do not repeat your opening.`;
    const [advReb, skpReb] = await Promise.all([
        ask(rebuttalPrompt(advOpen.text, skpOpen.text), ADVOCATE, ArgumentSchema),
        ask(rebuttalPrompt(skpOpen.text, advOpen.text), SKEPTIC, ArgumentSchema),
    ]);

    const messages: Message[] = [
        { id: "a1", agent: "advocate", stage: "opening", text: advOpen.text },
        { id: "s1", agent: "skeptic", stage: "opening", text: skpOpen.text },
        { id: "a2", agent: "advocate", stage: "rebuttal", text: advReb.text },
        { id: "s2", agent: "skeptic", stage: "rebuttal", text: skpReb.text },
    ];

    // Final judge sees the facts and the whole debate.
    const transcript = messages
        .map((m) => `${m.agent === "advocate" ? "Advocate" : "Skeptic"} (${m.stage}): ${m.text}`)
        .join("\n\n");
    const verdict = await ask(
        `Facts about the purchase:\n\n${facts}\n\nThe debate:\n\n${transcript}\n\nGive your verdict.`,
        JUDGE,
        VerdictSchema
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