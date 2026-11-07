import type { AiProvider } from "./types";
import { langchainProvider } from "./langchain";

// To switch vendors, change this one line.
export const ai: AiProvider = langchainProvider;