import { StyleSheet } from "react-native";
import { colors, layout, radius, spacing, textStyles } from "@/theme";

// Screen layout: header, history bar, scroll area, status, composer, footers.
export const screenStyles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },

    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: layout.borderWidth,
        borderBottomColor: colors.border,
    },
    back: { fontSize: 34, lineHeight: 36, color: colors.primary },

    historyBar: {
        minHeight: layout.controlHeightSmall,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.primaryTint,
    },

    chatArea: { flex: 1 },
    messages: {
        width: "100%",
        maxWidth: layout.maxContentWidth,
        alignSelf: "center",
        padding: spacing.lg,
        gap: spacing.md,
    },

    jumpWrap: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: spacing.md,
        alignItems: "center",
    },
    jumpButton: {
        minHeight: layout.controlHeightSmall,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },
    jumpText: { ...textStyles.label, color: colors.textOnPrimary },

    quickReplies: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.lg,
    },
    chip: {
        minHeight: layout.controlHeightSmall,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: layout.borderWidth,
        borderColor: colors.primary,
        backgroundColor: colors.primaryTint,
        alignItems: "center",
        justifyContent: "center",
    },
    chipText: { ...textStyles.button, color: colors.primary },

    composer: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: spacing.sm,
        padding: spacing.md,
        borderTopWidth: layout.borderWidth,
        borderTopColor: colors.border,
    },
    input: {
        ...textStyles.body,
        flex: 1,
        minHeight: layout.controlHeight,
        maxHeight: 120,
        paddingHorizontal: spacing.lg,
        paddingTop: 12,
        paddingBottom: 12,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceMuted,
        color: colors.text,
    },
    send: {
        width: layout.controlHeight,
        height: layout.controlHeight,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },
    sendDisabled: { backgroundColor: colors.disabledBg },
    sendText: { color: colors.textOnPrimary, fontSize: 22, fontWeight: "700" },

    footer: { padding: spacing.lg, gap: spacing.md },
    footerRow: { flexDirection: "row", gap: spacing.md },
    footerBack: { flex: 1 },
    footerNext: { flex: 2 },
});

// Chat bubbles, avatars, typing dots and the verdict card.
export const chatStyles = StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
    rowLeft: { justifyContent: "flex-start" },
    rowRight: { justifyContent: "flex-end" },
    leftColumn: { flexShrink: 1, maxWidth: "82%", gap: 2 },
    rightColumn: { flexShrink: 1, maxWidth: "82%", alignItems: "flex-end", gap: 2 },

    avatar: {
        width: 32,
        height: 32,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
    },
    avatarText: { color: colors.textOnPrimary, fontWeight: "700" },

    bubble: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm + 2,
        borderRadius: radius.lg,
    },
    bubbleTheirs: { borderBottomLeftRadius: 4 },
    typingBubble: { backgroundColor: colors.surfaceMuted },
    bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
    mineText: { ...textStyles.body, color: colors.textOnPrimary },

    dotsRow: { flexDirection: "row", gap: 5, paddingVertical: 6, paddingHorizontal: 4 },
    dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.textMuted },

    verdictCard: {
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.lg,
        borderWidth: layout.borderWidth,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    verdictBadge: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
    },
    listBlock: { gap: spacing.xs },
    listRow: { flexDirection: "row", gap: spacing.sm },
    bullet: { ...textStyles.body, color: colors.textSecondary },
});

// Mascot placeholder. Restyle or delete this when the real mascot exists.
export const mascotStyles = StyleSheet.create({
    wrap: { alignItems: "center", paddingTop: spacing.md },
    stage: {
        width: 72,
        height: 72,
        borderRadius: radius.lg,
        borderWidth: layout.borderWidth,
        borderStyle: "dashed",
        borderColor: colors.borderStrong,
        backgroundColor: colors.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
    },
    stageActive: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
});

// The strip under the chat that says what is happening and when to tap.
export const statusStyles = StyleSheet.create({
    strip: {
        minHeight: layout.controlHeightSmall + spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs,
        alignItems: "center",
        justifyContent: "center",
    },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    pill: {
        minHeight: layout.controlHeightSmall,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: layout.borderWidth,
        borderColor: colors.primary,
        backgroundColor: colors.primaryTint,
    },
    pillText: { ...textStyles.button, color: colors.primary },
    chevron: { ...textStyles.subheading, color: colors.primary },
});