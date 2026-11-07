import "dotenv/config";

const list = (v?: string) =>
    (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export const config = {
    port: Number(process.env.PORT) || 3000,
    geminiApiKey: process.env.GEMINI_API_KEY ?? "",
    models: [process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite", ...list(process.env.GEMINI_FALLBACK_MODELS)],
    appToken: process.env.APP_TOKEN ?? "",
    corsOrigins: list(process.env.CORS_ORIGINS),
    maxConcurrentAiCalls: 4,
};

if (!config.geminiApiKey) {
    throw new Error("GEMINI_API_KEY is missing. Copy .env.example to .env and fill it in.");
}
console.log("tracing:", process.env.LANGSMITH_TRACING, "| key set:", !!process.env.LANGSMITH_API_KEY, "| project:", process.env.LANGSMITH_PROJECT);
