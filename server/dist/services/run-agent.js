import { HttpError } from "../errors.js";
import { limited } from "../providers/limiter.js";
// Replaces askJson for the debate agents: limiter + error handling.
export async function runAgent(chain, input) {
    try {
        return await limited(() => chain.invoke({ input }));
    }
    catch (err) {
        console.warn("Agent call failed:", String(err).slice(0, 200));
        throw new HttpError(502, "The AI gave an unreadable answer. Please try again.");
    }
}
