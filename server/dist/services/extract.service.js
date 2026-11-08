import { createHash } from "node:crypto";
import { createCache } from "../lib/cache.js";
import { askJson } from "./ai-json.js";
import { EXTRACT } from "../prompts/extract.js";
import { AiExtractionSchema, } from "../schemas.js";
// Clean the AI's answer. Missing values stay null so the user can fill them in.
function normalize(raw) {
    const warnings = [];
    const items = raw.items
        .map((i) => ({
        name: i.name.trim(),
        category: i.category?.trim() || null,
        price: i.price != null ? Math.round(i.price * 100) / 100 : null,
        quantity: i.quantity ?? null,
        notes: i.notes?.trim() || null,
    }))
        .filter((i) => i.name.length > 0);
    if (items.length === 0)
        warnings.push("No products were found in this screenshot.");
    for (const i of items) {
        if (i.price === null)
            warnings.push(`Price not found for "${i.name}". Please enter it.`);
    }
    return { items, warnings };
}
async function compute(input) {
    const raw = await askJson({
        prompt: "Extract the products from this screenshot.",
        system: EXTRACT,
        image: { mimeType: input.mimeType, base64: input.imageBase64 },
    }, AiExtractionSchema);
    return normalize(raw);
}
// Same image within 10 minutes = same result, no extra Gemini call.
const cache = createCache(50, 10 * 60_000);
export function extractProducts(input) {
    const key = createHash("sha256").update(input.imageBase64).digest("hex");
    return cache(key, () => compute(input));
}
