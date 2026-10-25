import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { colors, layout, radius, spacing } from "../theme";
import { AppText } from "./AppText";

type Variant = "primary" | "secondary" | "danger";

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: "regular" | "small";
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

function backgroundFor(variant: Variant, pressed: boolean, inactive: boolean): string {
  if (inactive) return variant === "danger" ? "transparent" : colors.disabledBg;
  if (variant === "primary") return pressed ? colors.primaryPressed : colors.primary;
  if (variant === "secondary") return pressed ? colors.primaryTintPressed : colors.primaryTint;
  return pressed ? colors.dangerTint : "transparent";
}

function textColorFor(variant: Variant, inactive: boolean): string {
  if (inactive) return colors.disabledText;
  if (variant === "primary") return colors.textOnPrimary;
  if (variant === "secondary") return colors.primary;
  return colors.danger;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "regular",
  disabled = false,
  loading = false,
  style,
}: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === "small" && styles.small,
        { backgroundColor: backgroundFor(variant, pressed, inactive) },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <AppText variant="button" style={{ color: textColorFor(variant, inactive) }}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.controlHeight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  small: {
    minHeight: layout.controlHeightSmall,
    paddingHorizontal: spacing.md,
  },
});
