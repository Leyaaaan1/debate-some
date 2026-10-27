// SAVE AS: src/components/vintage/Ornaments.tsx   (NEW FILE, nothing to replace)
// Shared antique building blocks: double-rule frame, section plaque, banig weave strip, rubber stamp.
import type { ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, palette, paper, radius, spacing, textStyles, vintageFonts } from "@/theme";

// ---------- PaperPanel: antique double-rule frame ----------
type PanelProps = {
    children: ReactNode;
    tone?: "light" | "deep";
    ornate?: boolean; // adds diamond corner marks
    padding?: number;
    style?: StyleProp<ViewStyle>;
};

export function PaperPanel({ children, tone = "light", ornate = false, padding = spacing.lg, style }: PanelProps) {
    return (
        <View style={[panel.outer, style]}>
            <View style={[panel.inner, { backgroundColor: tone === "deep" ? paper.deep : paper.light, padding }]}>
                {children}
            </View>
            {ornate ? (
                <>
                    <Text style={[panel.corner, panel.tl]}>◆</Text>
                    <Text style={[panel.corner, panel.tr]}>◆</Text>
                    <Text style={[panel.corner, panel.bl]}>◆</Text>
                    <Text style={[panel.corner, panel.br]}>◆</Text>
                </>
            ) : null}
        </View>
    );
}

// ---------- Plaque: section heading with double rules either side ----------
export function Plaque({ title, caption }: { title: string; caption?: string }) {
    return (
        <View style={plaque.wrap} accessibilityRole="header">
            <View style={plaque.rule} />
            <View style={plaque.body}>
                <Text style={plaque.title}>{title}</Text>
                {caption ? <Text style={plaque.caption}>{caption}</Text> : null}
            </View>
            <View style={plaque.rule} />
        </View>
    );
}

// ---------- BanigStrip: woven-mat pattern built from tiny squares ----------
const WEAVE = [palette.green900, paper.edge, palette.green700, paper.deep];

export function BanigStrip({ rows = 2, size = 8, cols = 90 }: { rows?: number; size?: number; cols?: number }) {
    return (
        <View
            style={{ height: rows * size, overflow: "hidden" }}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            {Array.from({ length: rows }).map((_, r) => (
                <View key={r} style={{ flexDirection: "row" }}>
                    {Array.from({ length: cols }).map((__, c) => (
                        <View
                            key={c}
                            style={{ width: size, height: size, flexShrink: 0, backgroundColor: WEAVE[(r + c) % WEAVE.length] }}
                        />
                    ))}
                </View>
            ))}
        </View>
    );
}

// ---------- Stamp: slightly tilted rubber-stamp label ----------
export function Stamp({ label }: { label: string }) {
    return (
        <View style={stamp.box}>
            <Text style={stamp.text}>{label.toUpperCase()}</Text>
        </View>
    );
}

const panel = StyleSheet.create({
    outer: {
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: radius.sm,
        backgroundColor: paper.base,
        padding: 3,
    },
    inner: {
        borderWidth: 1,
        borderColor: colors.accent,
        borderRadius: radius.sm - 3,
    },
    corner: {
        position: "absolute",
        fontSize: 10,
        lineHeight: 12,
        color: colors.accent,
        backgroundColor: paper.base,
    },
    tl: { top: -7, left: -6 },
    tr: { top: -7, right: -6 },
    bl: { bottom: -7, left: -6 },
    br: { bottom: -7, right: -6 },
});

const plaque = StyleSheet.create({
    wrap: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    rule: {
        flex: 1,
        height: 5,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: colors.accent,
    },
    body: { alignItems: "center" },
    title: {
        ...textStyles.subheading,
        fontFamily: vintageFonts.serif,
        color: colors.primary,
        textTransform: "uppercase",
        letterSpacing: 1.5,
    },
    caption: {
        ...textStyles.caption,
        fontFamily: vintageFonts.serif,
        fontStyle: "italic",
        color: colors.textSecondary,
    },
});

const stamp = StyleSheet.create({
    box: {
        borderWidth: 2,
        borderColor: colors.accent,
        borderRadius: radius.sm,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        transform: [{ rotate: "-3deg" }],
    },
    text: {
        ...textStyles.caption,
        fontFamily: vintageFonts.serif,
        fontWeight: "700",
        letterSpacing: 1.2,
        color: colors.accent,
    },
});