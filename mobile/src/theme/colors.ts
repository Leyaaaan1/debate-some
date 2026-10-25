// The five greens come from the reference palette. Everything else is neutral.
export const palette = {
  green900: "#013220",
  green800: "#014421",
  green700: "#026440",
  green600: "#038C65",
  green500: "#04B486",
} as const;

// Contrast notes (on white):
//  green900 / green800 / green700 are safe for text.
//  green600 is for large text and icons only.
//  green500 is for fills and highlights, never for text.
export const colors = {
  primary: palette.green900,
  primaryPressed: palette.green800,
  accent: palette.green700,
  highlight: palette.green500,
  primaryTint: "#E8F3EE",
  primaryTintPressed: "#D5E9DF",

  background: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceMuted: "#F5F7F6",
  border: "#E1E5E3",
  borderStrong: "#C5CCC8",

  text: "#0D1210",
  textSecondary: "#47514C",
  textMuted: "#66706B",
  textOnPrimary: "#FFFFFF",

  disabledBg: "#E6E9E7",
  disabledText: "#8E9893",

  danger: "#B3261E",
  dangerTint: "#FCEBEA",
  warning: "#8A5A00",
  warningTint: "#FFF4DB",
} as const;

export const agentColors = {
  advocate: { bg: colors.primaryTint, fg: palette.green800 },
  skeptic: { bg: colors.surfaceMuted, fg: colors.text },
} as const;

export const verdictColors = {
  BUY: { bg: colors.primaryTint, fg: palette.green800 },
  WAIT: { bg: colors.warningTint, fg: colors.warning },
  DONT_BUY: { bg: colors.dangerTint, fg: colors.danger },
} as const;
