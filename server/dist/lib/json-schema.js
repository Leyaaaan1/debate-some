import { zodToJsonSchema } from "zod-to-json-schema";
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
function clean(node) {
    if (Array.isArray(node))
        return node.map(clean);
    if (node === null || typeof node !== "object")
        return node;
    const out = {};
    for (const [key, value] of Object.entries(node)) {
        if (key === "properties") {
            // The keys here are field names, so do not filter them. Clean what is inside each one.
            out.properties = Object.fromEntries(Object.entries(value).map(([name, sub]) => [name, clean(sub)]));
        }
        else if (ALLOWED_KEYS.has(key)) {
            out[key] = clean(value);
        }
    }
    return out;
}
// Building a schema is not free, so each one is built only once.
const cache = new WeakMap();
export function toGeminiSchema(schema) {
    const hit = cache.get(schema);
    if (hit)
        return hit;
    const built = clean(zodToJsonSchema(schema, { $refStrategy: "none" }));
    cache.set(schema, built);
    return built;
}
