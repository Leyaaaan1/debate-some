import { zodToJsonSchema } from "zod-to-json-schema";
import type { ZodTypeAny } from "zod";

export type JsonSchema = Record<string, unknown>;

const ALLOWED_KEYS = new Set([
    "type",
    "properties",
    "required",
    "items",
    "enum",
    "description",
    "title",
    "minItems",
    "maxItems",
    "minimum",
    "maximum",
    "minLength",
    "maxLength",
    "anyOf",
    "format",
]);

function clean(node: unknown): unknown {
    if (Array.isArray(node)) return node.map(clean);
    if (node === null || typeof node !== "object") return node;

    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node)) {
        if (key === "properties") {
            // The keys here are field names, so do not filter them. Clean what is inside each one.
            out.properties = Object.fromEntries(
                Object.entries(value as Record<string, unknown>).map(([name, sub]) => [name, clean(sub)])
            );
        } else if (ALLOWED_KEYS.has(key)) {
            out[key] = clean(value);
        }
    }
    return out;
}

// Building a schema is not free, so each one is built only once.
const cache = new WeakMap<object, JsonSchema>();

export function toGeminiSchema(schema: ZodTypeAny): JsonSchema {
    const hit = cache.get(schema);
    if (hit) return hit;
    const built = clean(zodToJsonSchema(schema, { $refStrategy: "none" })) as JsonSchema;
    cache.set(schema, built);
    return built;
}