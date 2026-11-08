import { runAgent } from "./run-agent.js";
import { buildJudgeFacts } from "./finance.service.js";
import { enforce, findProblems, type VerdictResult } from "./guardrails.js";
import type { Purchase } from "../schemas.js";
import {judgeChain} from "../chains/index.js";

type AskJudge = (prompt: string) => Promise<VerdictResult>;

// `ask` is only a parameter so tests can replace the AI.
export async function runJudge(
    purchase: Purchase,
    body: string,
    ask: AskJudge = (p) => runAgent(judgeChain, p)
) {
    const prompt = `Facts about the purchase:\n\n${buildJudgeFacts(purchase)}\n\n${body}`;
    let verdict = await ask(prompt);

    // If the Judge broke a rule, ask once more and say which rule.
    const problems = findProblems(purchase, verdict);
    if (problems.length > 0) {
        console.warn("Judge broke an app rule, asking again:", problems.join(" ").slice(0, 200));
        verdict = await ask(
            `${prompt}\n\nYour previous answer broke an app rule. ${problems.join(" ")} Give the verdict again and follow the App checks.`
        );
    }

    // Still wrong? The app fixes it, so the user never sees a broken answer.
    const { result, changes } = enforce(purchase, verdict);
    if (changes.length > 0) console.warn("Judge answer fixed by the app:", changes.join(" | "));
    return result;
}