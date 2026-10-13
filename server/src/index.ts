import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MODELS = [
    process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite",
    ...(process.env.GEMINI_FALLBACK_MODELS ?? "")
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean),
];

// Tries each model in order until one works.
async function generate(prompt: string) {
    let lastError: unknown;
    for (const model of MODELS) {
        try {
            const result = await ai.models.generateContent({
                model,
                contents: prompt,
            });
            return { model, text: result.text ?? "" };
        } catch (err) {
            console.warn(`Model ${model} failed, trying next...`, String(err).slice(0, 150));
            lastError = err;
        }
    }
    throw lastError;
}

app.get("/health", (_req, res) => {
    res.json({ ok: true, models: MODELS });
});

app.get("/test-ai", async (_req, res) => {
    try {
        const out = await generate("Reply with one short sentence saying hello.");
        res.json({ usedModel: out.model, reply: out.text });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: String(err) });
    }
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}, models: ${MODELS.join(" > ")}`));