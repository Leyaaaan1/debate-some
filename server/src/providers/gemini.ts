import { GoogleGenAI } from "@google/genai";
import { config } from "../config";
import { HttpError } from "../errors";
import type { AiProvider, AiRequest } from "./types";

const client = new GoogleGenAI({ apiKey: config.geminiApiKey });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Limits how many Gemini calls run at once so a few users cannot burn the
// per-minute quota in one burst.
let active = 0;
const waiters: (() => void)[] = [];
async function acquire() {
    if (active < config.maxConcurrentAiCalls) {
        active++;
        return;
    }
    await new Promise<void>((resolve) => waiters.push(resolve));
}
function release() {
    const next = waiters.shift();
    if (next) next(); // hand the slot straight to the next waiter
    else active--;
}

async function callWithFallback(req: AiRequest): Promise<string> {
    const contents = req.image
        ? [
            {
                role: "user",
                parts: [
                    { inlineData: { mimeType: req.image.mimeType, data: req.image.base64 } },
                    { text: req.prompt },
                ],
            },
        ]
        : req.prompt;

    let lastError: unknown;
    // Round 2 waits 8s because free tiers often hit per-minute limits.
    for (let round = 0; round < 2; round++) {
        for (const model of config.models) {
            try {
                const result = await client.models.generateContent({
                    model,
                    contents,
                    config: {
                        systemInstruction: req.system,
                        responseMimeType: req.json ? "application/json" : undefined,
                    },
                });
                return result.text ?? "";
            } catch (err) {
                lastError = err;
                console.warn(`Model ${model} failed:`, String(err).slice(0, 150));
            }
        }
        if (round === 0) await sleep(8000);
    }
    console.error("All Gemini models failed:", String(lastError).slice(0, 300));
    throw new HttpError(503, "The AI service is busy right now. Please try again in a minute.");
}

export const geminiProvider: AiProvider = {
    async generate(req) {
        await acquire();
        try {
            return await callWithFallback(req);
        } finally {
            release();
        }
    },
};