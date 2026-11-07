export type AiImage = { mimeType: string; base64: string };

// A function the AI is allowed to ask for. `parameters` is a JSON Schema.
export type AiTool = {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
};

// The AI asked for a function to be run with these arguments.
export type AiToolCall = { name: string; args: Record<string, unknown> };

export type AiRequest = {
    prompt: string;
    system?: string;
    json?: boolean;
    // JSON Schema the answer must follow (only used together with json: true).
    schema?: Record<string, unknown>;
    // Functions the AI may ask for (only used by callTool).
    tools?: AiTool[];
    image?: AiImage;
};

// Any AI vendor only has to implement these two methods.
export interface AiProvider {
    generate(req: AiRequest): Promise<string>;
    // Returns the function the AI asked for, or null if it did not ask for any.
    callTool(req: AiRequest): Promise<AiToolCall | null>;
}