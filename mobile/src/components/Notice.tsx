import { StyleSheet, View } from "react-native";
import { colors, radius, spacing } from "../theme";
import { AppText } from "./AppText";

type Tone = "error" | "warning" | "info";

const tones = {
  error: { bg: colors.dangerTint, fg: colors.danger },
  warning: { bg: colors.warningTint, fg: colors.warning },
  info: { bg: colors.primaryTint, fg: colors.primary },
} as const;

type Props = { tone?: Tone; children: string };

export function Notice({ tone = "info", children }: Props) {
  const palette = tones[tone];
  return (
    <View
      accessibilityRole={tone === "error" ? "alert" : undefined}
      style={[styles.box, { backgroundColor: palette.bg }]}
    >
      <AppText variant="label" style={{ color: palette.fg }}>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: spacing.md,
    borderRadius: radius.md,
  },
});
