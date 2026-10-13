import { StyleSheet } from "react-native";
import { common } from "./common.styles";
import { colors, radius, space } from "../theme";

export const styles = StyleSheet.create({
    ...common,
    content: { padding: space.lg, paddingBottom: 48, gap: space.md }, // overrides the shared one

    centerBox: { alignItems: "center", paddingVertical: 80, gap: space.md },
    centerTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
    centerNote: { fontSize: 13, color: colors.muted },

    stage: {
        fontSize: 12,
        fontWeight: "700",
        color: colors.muted,
        textTransform: "uppercase",
        letterSpacing: 0.8,
        textAlign: "center",
        marginTop: space.md,
    },

    // chat bubbles
    row: { flexDirection: "row", gap: 8, alignItems: "flex-end" },
    rowRight: { flexDirection: "row-reverse" },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
    },
    avatarText: { fontSize: 18 },
    bubble: {
        flexShrink: 1,
        maxWidth: "85%",
        padding: space.md,
        borderRadius: radius.card,
        gap: 4,
    },
    bubbleName: { fontSize: 12, fontWeight: "800" },
    bubbleText: { fontSize: 15, lineHeight: 22, color: colors.text },

    // verdict
    verdictBadge: {
        alignSelf: "flex-start",
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: radius.pill,
    },
    verdictText: { fontSize: 22, fontWeight: "900", letterSpacing: 0.5 },
    confidence: { fontSize: 13, color: colors.muted },
    summary: { fontSize: 16, lineHeight: 23, color: colors.text },
    section: { gap: 4 },
    sectionTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
    bullet: { fontSize: 14, lineHeight: 20, color: colors.text },
});