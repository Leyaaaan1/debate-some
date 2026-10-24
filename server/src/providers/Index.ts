import type { AiProvider } from "./types";
import { geminiProvider } from "./gemini";

// To switch vendors, change this one line.
export const ai: AiProvider = geminiProvider;