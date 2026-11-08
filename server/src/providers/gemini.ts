import { GoogleGenAI, FunctionCallingConfigMode } from "@google/genai";
import { config } from "../config.js";
import { HttpError } from "../errors.js";
import type { AiProvider, AiRequest, AiToolCall } from "./types.js";
import { limited } from "./limiter.js";
const client = new GoogleGenAI({ apiKey: config.geminiApiKey });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));


type GenerateParams = Parameters<typeof client.models.generateContent>[0];
type Reply = { text?: string; functionCalls?: { name?: string; args?: Record<string, unknown> }[] };
type Generate = (params: GenerateParams) => Promise<Reply>;
const realGenerate: Generate = (params) => client.models.generateContent(params);

// A 400 means Gemini did not like what we sent (for example, a schema it cannot handle).
const isBadRequest = (err: unknown) =>
    (err as { status?: number } | null)?.status === 400 || /INVALID_ARGUMENT/i.test(String(err));

// Tries each model in order, twice. `read` pulls what we want out of Gemini's reply.
// `generate` is only a parameter so tests can replace the real Gemini call.
async function callModels<T>(req: AiRequest, generate: Generate, read: (r: Reply) => T): Promise<T> {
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

    const tools = req.tools?.length
        ? [
            {
                functionDeclarations: req.tools.map((t) => ({
                    name: t.name,
                    description: t.description,
                    parametersJsonSchema: t.parameters,
                })),
            },
        ]
        : undefined;

    let lastError: unknown;
    // Round 2 waits 8s because free tiers often hit per-minute limits.
    for (let round = 0; round < 2; round++) {
        for (const model of config.models) {
            const run = (schema?: Record<string, unknown>) =>
                generate({
                    model,
                    contents,
                    config: {
                        systemInstruction: req.system,
                        responseMimeType: req.json ? "application/json" : undefined,
                        responseJsonSchema: schema,
                        tools,
                        toolConfig: tools
                            ? { functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO } }
                            : undefined,
                    },
                });
            try {
                let result: Reply;
                try {
                    result = await run(req.json ? req.schema : undefined);
                } catch (err) {
                    // The schema itself may be the problem. Try this model once without it;
                    // askJson still checks the shape, so nothing breaks.
                    if (req.schema && isBadRequest(err)) {
                        console.warn(`Model ${model} rejected the schema, retrying without it:`, String(err).slice(0, 150));
                        result = await run();
                    } else {
                        throw err;
                    }
                }
                return read(result);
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

export const callWithFallback = (req: AiRequest, generate: Generate = realGenerate) =>
    callModels(req, generate, (r) => r.text ?? "");

export const callToolWithFallback = (req: AiRequest, generate: Generate = realGenerate) =>
    callModels(req, generate, (r): AiToolCall | null => {
        const call = r.functionCalls?.[0];
        return call?.name ? { name: call.name, args: call.args ?? {} } : null;
    });

export const geminiProvider: AiProvider = {
    generate: (req) => limited(() => callWithFallback(req)),
    callTool: (req) => limited(() => callToolWithFallback(req)),
};