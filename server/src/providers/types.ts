export type AiImage = { mimeType: string; base64: string };

export type AiRequest = {
    prompt: string;
    system?: string;
    json?: boolean;
    image?: AiImage;
};

// Any AI vendor only has to implement this one method.
export interface AiProvider {
    generate(req: AiRequest): Promise<string>;
}