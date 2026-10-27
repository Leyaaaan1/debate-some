// SAVE AS: src/components/vintage/VintageScreen.tsx   (NEW FILE, nothing to replace)
// Drop-in look-alike for your <Screen title subtitle footer>: manila background, banig strip,
// editorial masthead, and a framed footer. Your old Screen component stays untouched.
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, layout, paper, spacing, textStyles, vintageFonts } from "@/theme";
import { BanigStrip } from "./Ornaments";

type Props = {
    title: string;
    subtitle?: string;
    kicker?: string; // small Filipino label above the title
    footer?: ReactNode;
    children: ReactNode;
};

export function VintageScreen({ title, subtitle, kicker, footer, children }: Props) {
    return (
        <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
            <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <BanigStrip rows={1} size={6} />
                <ScrollView
                    style={s.flex}
                    contentContainerStyle={s.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={s.column}>
                        <View style={s.masthead}>
                            {kicker ? <Text style={s.kicker}>{`◆  ${kicker.toUpperCase()}  ◆`}</Text> : null}
                            <Text style={s.title} accessibilityRole="header">
                                {title}
                            </Text>
                            {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
                            <View style={s.doubleRule} />
                        </View>
                        {children}
                    </View>
                </ScrollView>

                {footer ? (
                    <View style={s.footerOuter}>
                        <View style={s.footer}>{footer}</View>
                    </View>
                ) : null}
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: paper.base },
    flex: { flex: 1 },
    content: { padding: spacing.lg, paddingBottom: spacing.xxl },
    column: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", gap: spacing.lg },
    masthead: { alignItems: "center", gap: spacing.xs },
    kicker: {
        ...textStyles.caption,
        fontFamily: vintageFonts.serif,
        letterSpacing: 2,
        color: colors.accent,
    },
    title: {
        ...textStyles.title,
        fontFamily: vintageFonts.serif,
        color: colors.primary,
        textAlign: "center",
    },
    subtitle: {
        ...textStyles.body,
        fontFamily: vintageFonts.serif,
        fontStyle: "italic",
        color: colors.textSecondary,
        textAlign: "center",
    },
    doubleRule: {
        alignSelf: "stretch",
        height: 6,
        marginTop: spacing.sm,
        borderTopWidth: 2,
        borderBottomWidth: 1,
        borderColor: colors.primary,
    },
    footerOuter: {
        backgroundColor: paper.base,
        borderTopWidth: 2,
        borderTopColor: colors.primary,
    },
    footer: {
        width: "100%",
        maxWidth: layout.maxContentWidth,
        alignSelf: "center",
        marginTop: 2,
        padding: spacing.lg,
        gap: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.accent,
    },
});