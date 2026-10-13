import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const MODELS = [
    process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite",
    ...(process.env.GEMINI_FALLBACK_MODELS ?? "")
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean),
];

type Options = { system?: string; json?: boolean };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Tries each model in order. If all fail, waits 8 seconds and tries once more
// (free tiers often hit per-minute limits).
export async function generate(prompt: string, opts: Options = {}): Promise<string> {
    let lastError: unknown;
    for (let round = 0; round < 2; round++) {
        for (const model of MODELS) {
            try {
                const result = await ai.models.generateContent({
                    model,
                    contents: prompt,
                    config: {
                        systemInstruction: opts.system,
                        responseMimeType: opts.json ? "application/json" : undefined,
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
    throw lastError;
}