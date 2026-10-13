import { StyleSheet } from "react-native";
import { common } from "./common.styles";
import { colors, radius, space } from "../theme";

export const styles = StyleSheet.create({
    ...common,

    // fields
    field: { gap: 6 },
    label: { fontSize: 14, fontWeight: "600", color: colors.text },
    inputWrap: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.input,
        backgroundColor: "#FCFCFD",
        paddingHorizontal: space.md,
    },
    inputWrapMulti: { alignItems: "flex-start" },
    prefix: { fontSize: 16, color: colors.muted, marginRight: 6 },
    input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 12 },
    inputMulti: { minHeight: 84, textAlignVertical: "top" },
    hint: { fontSize: 12, color: colors.muted },

    // screenshot
    dropzone: {
        borderWidth: 1.5,
        borderStyle: "dashed",
        borderColor: colors.border,
        borderRadius: radius.input,
        paddingVertical: 28,
        alignItems: "center",
        gap: 4,
        backgroundColor: "#FCFCFD",
    },
    dropIcon: { fontSize: 28 },
    dropTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
    dropHint: {
        fontSize: 12,
        color: colors.muted,
        textAlign: "center",
        paddingHorizontal: space.lg,
    },
    preview: {
        width: "100%",
        height: 220,
        borderRadius: radius.input,
        backgroundColor: colors.bg,
    },
    previewActions: { flexDirection: "row", gap: space.lg, marginTop: space.sm },
    linkText: { fontSize: 14, fontWeight: "600", color: colors.primary },
    linkTextDanger: { color: colors.warning },

    // payment toggle
    segment: {
        flexDirection: "row",
        backgroundColor: colors.bg,
        borderRadius: radius.input,
        padding: 4,
    },
    segmentItem: {
        flex: 1,
        paddingVertical: 10,
        alignItems: "center",
        borderRadius: radius.input - 2,
    },
    segmentItemActive: { backgroundColor: colors.card },
    segmentText: { fontSize: 15, fontWeight: "600", color: colors.muted },
    segmentTextActive: { color: colors.primaryDark },

    // installment total
    totalBox: {
        backgroundColor: colors.primarySoft,
        borderRadius: radius.input,
        padding: space.md,
        gap: 2,
    },
    totalLabel: { fontSize: 13, color: colors.primaryDark },
    totalValue: { fontSize: 22, fontWeight: "800", color: colors.primaryDark },
    totalExtra: { fontSize: 13, color: colors.warning },
});