// SAVE AS: src/theme/vintage.ts   (NEW FILE, nothing to replace)
// THEN add ONE line to the bottom of src/theme/index.ts:
//     export * from "./vintage";
//
// Your colors.ts / typography.ts / spacing.ts are NOT touched. This file only ADDS
// the manila-paper fills and two font families. All ink, borders and accents in the
// redesign still come from your existing green palette + neutral tokens.
import { Platform } from "react-native";

// Manila paper / parchment fills. Text on these always uses colors.text / colors.textSecondary.
export const paper = {
    base: "#F3EAD3", // screen background (manila)
    light: "#FAF5E6", // card interior (lighter sheet)
    deep: "#E6D9B8", // mats, wells, aged edges
    edge: "#C8B68A", // faded rules, ornaments
} as const;

// Editorial serif for headings, typewriter mono for the RPG dialogue.
// These are system fonts, so no extra installs are needed.
export const vintageFonts = {
    serif: Platform.select({ ios: "Georgia", android: "serif", default: "serif" }),
    mono: Platform.select({ ios: "Courier New", android: "monospace", default: "monospace" }),
} as const;