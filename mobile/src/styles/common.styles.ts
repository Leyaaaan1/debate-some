import { StyleSheet } from "react-native";
import { colors, radius, space } from "../theme";

export const common = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: space.lg, paddingTop: 64, paddingBottom: 48, gap: space.lg },

    title: { fontSize: 30, fontWeight: "800", color: colors.text },
    subtitle: { fontSize: 15, color: colors.muted, lineHeight: 21 },

    card: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: space.lg,
        gap: space.md,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
    cardNote: { fontSize: 13, color: colors.muted, lineHeight: 18 },

    button: {
        backgroundColor: colors.primary,
        borderRadius: radius.input,
        paddingVertical: 16,
        alignItems: "center",
    },
    buttonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
    buttonSecondary: {
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        borderRadius: radius.input,
        paddingVertical: 16,
        alignItems: "center",
    },
    buttonSecondaryText: { color: colors.text, fontSize: 16, fontWeight: "600" },
    footnote: { fontSize: 12, color: colors.muted, textAlign: "center" },

    statusPill: {
        alignSelf: "flex-start",
        backgroundColor: colors.primarySoft,
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
    },
    statusPillBad: { backgroundColor: colors.dangerSoft },
    statusText: { fontSize: 12, fontWeight: "600", color: colors.primaryDark },
    statusTextBad: { color: colors.danger },
});