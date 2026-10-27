// SAVE AS: src/screens/debate/arenaStyles.ts   (NEW FILE)
// Replaces the old "./debate/styles" import in DebateScreen only. Leave your old styles.ts in place
// (you can delete it later once nothing else imports it).
import { StyleSheet } from "react-native";
import { colors, layout, paper, radius, spacing, textStyles, vintageFonts } from "@/theme";

export const arenaStyles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: paper.base },
    flex: { flex: 1 },

    // header plate
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
    },
    backBtn: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: radius.sm,
        backgroundColor: paper.light,
    },
    back: { fontSize: 30, lineHeight: 32, fontFamily: vintageFonts.serif, color: colors.primary },
    itemName: { ...textStyles.subheading, fontFamily: vintageFonts.serif, color: colors.primary },
    itemSub: {
        ...textStyles.label,
        fontFamily: vintageFonts.serif,
        fontStyle: "italic",
        color: colors.textSecondary,
    },

    arenaWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs },

    // history toggle
    historyBar: {
        alignSelf: "center",
        minHeight: 36,
        justifyContent: "center",
        paddingHorizontal: spacing.md,
    },

    // log (finished messages)
    chatArea: {
        flex: 1,
        minHeight: 170,
        marginHorizontal: spacing.lg,
        marginTop: spacing.sm,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        borderRadius: radius.sm,
        backgroundColor: paper.light,
        overflow: "hidden",
    },
    messages: { padding: spacing.md, gap: spacing.sm },
    jumpWrap: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: spacing.sm,
        alignItems: "center",
    },
    jumpButton: {
        minHeight: layout.controlHeightSmall,
        justifyContent: "center",
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: 2,
        borderColor: paper.edge,
        backgroundColor: colors.primary,
    },
    jumpText: { ...textStyles.label, fontFamily: vintageFonts.mono, color: colors.textOnPrimary },

    // bottom dock: dialogue box + composer
    dock: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, gap: spacing.sm },

    composer: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: spacing.sm,
        padding: spacing.xs,
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: radius.sm,
        backgroundColor: paper.light,
    },
    input: {
        flex: 1,
        minHeight: layout.controlHeight - 8,
        maxHeight: 96,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        fontFamily: vintageFonts.mono,
        fontSize: 16,
        color: colors.text,
    },
    send: {
        width: layout.controlHeight - 8,
        height: layout.controlHeight - 8,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: radius.sm,
        backgroundColor: colors.primary,
    },
    sendDisabled: { backgroundColor: colors.disabledBg },
    sendText: { fontSize: 20, lineHeight: 24, color: colors.textOnPrimary },
    sendTextDisabled: { color: colors.disabledText },

    // error / done footers
    footer: {
        padding: spacing.lg,
        gap: spacing.md,
        borderTopWidth: 2,
        borderTopColor: colors.primary,
        backgroundColor: paper.base,
    },
    footerRow: { flexDirection: "row", gap: spacing.md },
    footerBack: { flex: 1 },
    footerNext: { flex: 2 },
});