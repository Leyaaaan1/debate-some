import type { TextStyle } from "react-native";

export const fontSize = { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, xxl: 28 } as const;

export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

const lineHeight = (size: number, ratio: number) => Math.round(size * ratio);

export const textStyles = {
  title: { fontSize: fontSize.xxl, lineHeight: lineHeight(fontSize.xxl, 1.25), fontWeight: fontWeight.bold },
  heading: { fontSize: fontSize.xl, lineHeight: lineHeight(fontSize.xl, 1.3), fontWeight: fontWeight.semibold },
  subheading: { fontSize: fontSize.lg, lineHeight: lineHeight(fontSize.lg, 1.35), fontWeight: fontWeight.semibold },
  body: { fontSize: fontSize.md, lineHeight: lineHeight(fontSize.md, 1.5), fontWeight: fontWeight.regular },
  bodyStrong: { fontSize: fontSize.md, lineHeight: lineHeight(fontSize.md, 1.5), fontWeight: fontWeight.medium },
  label: { fontSize: fontSize.sm, lineHeight: lineHeight(fontSize.sm, 1.4), fontWeight: fontWeight.medium },
  caption: { fontSize: fontSize.xs, lineHeight: lineHeight(fontSize.xs, 1.4), fontWeight: fontWeight.regular },
  button: { fontSize: fontSize.md, lineHeight: lineHeight(fontSize.md, 1.25), fontWeight: fontWeight.semibold },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textStyles;
