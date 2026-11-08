import { createHash } from "node:crypto";
import { createCache } from "../lib/cache.js";
import { askJson } from "./ai-json.js";
import { EXTRACT } from "../prompts/extract.js";
import {
    AiExtractionSchema,
    type ExtractRequest,
    type ExtractResult,
    type ExtractedItem,
} from "../schemas.js";
import type { z } from "zod";

// Clean the AI's answer. Missing values stay null so the user can fill them in.
function normalize(raw: z.infer<typeof AiExtractionSchema>): ExtractResult {
    const warnings: string[] = [];

    const items: ExtractedItem[] = raw.items
        .map((i) => ({
            name: i.name.trim(),
            category: i.category?.trim() || null,
            price: i.price != null ? Math.round(i.price * 100) / 100 : null,
            quantity: i.quantity ?? null,
            notes: i.notes?.trim() || null,
        }))
        .filter((i) => i.name.length > 0);

    if (items.length === 0) warnings.push("No products were found in this screenshot.");
    for (const i of items) {
        if (i.price === null) warnings.push(`Price not found for "${i.name}". Please enter it.`);
    }
    return { items, warnings };
}

async function compute(input: ExtractRequest): Promise<ExtractResult> {
    const raw = await askJson(
        {
            prompt: "Extract the products from this screenshot.",
            system: EXTRACT,
            image: { mimeType: input.mimeType, base64: input.imageBase64 },
        },
        AiExtractionSchema
    );
    return normalize(raw);
}

// Same image within 10 minutes = same result, no extra Gemini call.
const cache = createCache<ExtractResult>(50, 10 * 60_000);

export function extractProducts(input: ExtractRequest): Promise<ExtractResult> {
    const key = createHash("sha256").update(input.imageBase64).digest("hex");
    return cache(key, () => compute(input));
}
