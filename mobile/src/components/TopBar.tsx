// Save as src/components/TopBar.tsx
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radius, spacing, textStyles } from "@/theme";

type Props = {
    title: string;
    onBack?: () => void; // shows a back arrow
    onProfile?: () => void; // shows the profile button on the right
};

export function TopBar({ title, onBack, onProfile }: Props) {
    const insets = useSafeAreaInsets();

    return (
        <View style={[styles.bar, { paddingTop: insets.top }]}>
            <View style={styles.row}>
                <View style={styles.side}>
                    {onBack ? (
                        <Pressable onPress={onBack} hitSlop={12} accessibilityLabel="Go back">
                            <Text style={styles.back}>‹</Text>
                        </Pressable>
                    ) : null}
                </View>

                <Text style={styles.title} numberOfLines={1}>
                    {title}
                </Text>

                <View style={[styles.side, styles.sideRight]}>
                    {onProfile ? (
                        <Pressable
                            onPress={onProfile}
                            hitSlop={8}
                            style={styles.profile}
                            accessibilityRole="button"
                            accessibilityLabel="Open your profile"
                        >
                            <View style={styles.head} />
                            <View style={styles.body} />
                        </Pressable>
                    ) : null}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        backgroundColor: colors.background,
        borderBottomWidth: layout.borderWidth,
        borderBottomColor: colors.border,
    },
    row: {
        height: layout.controlHeight + spacing.sm,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: spacing.lg,
    },
    side: { width: 48, justifyContent: "center" },
    sideRight: { alignItems: "flex-end" },
    title: { ...textStyles.subheading, flex: 1, textAlign: "center", color: colors.text },
    back: { fontSize: 34, lineHeight: 36, color: colors.primary },
    profile: {
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        backgroundColor: colors.primaryTint,
        borderWidth: layout.borderWidth,
        borderColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
    },
    head: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.primary },
    body: {
        width: 20,
        height: 9,
        borderTopLeftRadius: 10,
        borderTopRightRadius: 10,
        backgroundColor: colors.primary,
    },
});