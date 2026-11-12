// SAVE AS: src/services/ocrExtract.ts   (NEW FILE, this is the missing file from your error)
// OCR only: reads the screenshot on the phone with expo-text-extractor. No AI, no network.
// The function keeps the name extractSmart so UploadScreen.tsx needs no change.
import type { PickedImage } from "@/services/imagePicker";
import { parseListing } from "@/services/listingParser";import type { ExtractedItem } from "@/types";

type OcrModule = {
    extractTextFromImage: (uri: string) => Promise<string[]>;
    isSupported: boolean;
};


// Loaded defensively: in Expo Go (no native module) this stays null instead of crashing the whole app.
let ocr: OcrModule | null = null;
try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ocr = require("expo-text-extractor") as OcrModule;
} catch {
    ocr = null;
}

export async function extractSmart(
    picked: PickedImage,
): Promise<{ items: ExtractedItem[]; warnings: string[] }> {
    if (!ocr || !ocr.isSupported) {
        // Thrown message is shown in the red notice on the Upload screen.
        throw new Error(
            "Reading screenshots needs the Tambag app build (not Expo Go). You can still add the item manually below.",
        );
    }

    const lines = await ocr.extractTextFromImage(picked.uri);
    console.log("[ocr] lines:", JSON.stringify(lines)); // send me these to tune the rules

    const parsed = parseListing(lines);
    if (!parsed) {
        // An empty list shows your existing "We couldn't find any products" notice.
        return {
            items: [],
            warnings: ["We couldn't read a clear name and price. Try a sharper screenshot, or add the item manually."],
        };
    }
    return { items: parsed.items as unknown as ExtractedItem[], warnings: parsed.warnings };
}