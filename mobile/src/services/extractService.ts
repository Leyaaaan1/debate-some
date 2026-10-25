import type { ExtractResult } from "../types";
import { postJson } from "./api";

export type ImageMimeType = "image/jpeg" | "image/png" | "image/webp";

// Must match ExtractRequestSchema on the server.
export type ExtractInput = { imageBase64: string; mimeType: ImageMimeType };

// If the server later swaps Gemini for an OCR service, this stays the same as
// long as the response keeps the { items, warnings } shape.
export function extractFromImage(input: ExtractInput): Promise<ExtractResult> {
  return postJson<ExtractResult>("/extract", input, 90_000);
}
