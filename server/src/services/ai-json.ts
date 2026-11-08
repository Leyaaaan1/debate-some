import type { z } from "zod";
import {AiRequest} from "../providers/types.js";
import {ai} from "../providers/index.js";
import {HttpError} from "../errors.js";


// One AI call that must return JSON matching the schema.
// Retries once if the reply is not valid JSON or does not match.
export async function askJson<T>(req: Omit<AiRequest, "json">, schema: z.ZodType<T>): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
        const raw = await ai.generate({ ...req, json: true });
        const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
        try {
            return schema.parse(JSON.parse(cleaned));
        } catch (err) {
            lastError = err;
        }
    }
    console.warn("AI reply failed validation:", String(lastError).slice(0, 200));
    throw new HttpError(502, "The AI gave an unreadable answer. Please try again.");
}