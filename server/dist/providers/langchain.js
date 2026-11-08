import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { config } from "../config.js";
import { HttpError } from "../errors.js";
import { limited } from "./limiter.js";
// One model object per name in config.models, in fallback order.
export const chatModels = config.models.map((model) => new ChatGoogleGenerativeAI({ model, apiKey: config.geminiApiKey, maxRetries: 2 }));
const toText = (c) => typeof c === "string" ? c : Array.isArray(c) ? c.map((p) => p.text ?? "").join("") : "";
function buildMessages(req) {
    const human = req.image
        ? new HumanMessage({
            content: [
                { type: "image_url", image_url: `data:${req.image.mimeType};base64,${req.image.base64}` },
                { type: "text", text: req.prompt },
            ],
        })
        : new HumanMessage(req.prompt);
    return req.system ? [new SystemMessage(req.system), human] : [human];
}
function fail(err) {
    console.error("All Gemini models failed:", String(err).slice(0, 300));
    throw new HttpError(503, "The AI service is busy right now. Please try again in a minute.");
}
async function generate(req) {
    const [first, ...rest] = chatModels;
    const runnable = rest.length ? first.withFallbacks({ fallbacks: rest }) : first;
    try {
        const res = await runnable.invoke(buildMessages(req));
        return toText(res.content);
    }
    catch (err) {
        return fail(err);
    }
}
async function callTool(req) {
    const tools = (req.tools ?? []).map((t) => ({
        name: t.name,
        description: t.description,
        schema: t.parameters,
    }));
    const bound = chatModels.map((m) => m.bindTools(tools));
    const [first, ...rest] = bound;
    const runnable = rest.length ? first.withFallbacks({ fallbacks: rest }) : first;
    try {
        const res = await runnable.invoke(buildMessages(req));
        const call = res.tool_calls?.[0];
        return call?.name ? { name: call.name, args: (call.args ?? {}) } : null;
    }
    catch (err) {
        return fail(err);
    }
}
export const langchainProvider = {
    generate: (req) => limited(() => generate(req)),
    callTool: (req) => limited(() => callTool(req)),
};
