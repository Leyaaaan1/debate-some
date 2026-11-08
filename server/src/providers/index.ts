import type { AiProvider } from "./types.js";
import { langchainProvider } from "./langchain.js";

// To switch vendors, change this one line.
export const ai: AiProvider = langchainProvider;