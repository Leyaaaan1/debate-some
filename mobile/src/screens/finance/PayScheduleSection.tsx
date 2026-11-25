import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppText, TextField } from "@/components";
import { colors, layout, radius, spacing, textStyles } from "@/theme";
import type { PayFrequency } from "@/types";
import type { ProfileDraft } from "./profileDraft";

type Props = {
    value: ProfileDraft;
    onChange: (next: ProfileDraft) => void;
};

const OPTIONS: { id: PayFrequency; label: string }[] = [
    { id: "semi_monthly", label: "Twice a month" },
    { id: "monthly", label: "Once a month" },
    { id: "weekly", label: "Every week" },
    { id: "irregular", label: "It varies" },
];

export function PayScheduleSection({ value, onChange }: Props) {
    const set = (patch: Partial<ProfileDraft>) => onChange({ ...value, ...patch });

    return (
        <View style={styles.wrap}>
            <AppText variant="subheading">How are you paid?</AppText>
            <AppText variant="label" color="textSecondary">
                Many employees in the Philippines are paid on the 15th and 30th. This helps us check
                whether your payments fit your paydays.
            </AppText>

            <View style={styles.chips}>
                {OPTIONS.map((o) => {
                    const selected = value.payFrequency === o.id;
                    return (
                        <Pressable
                            key={o.id}
                            onPress={() => set({ payFrequency: selected ? null : o.id })}
                            style={[styles.chip, selected && styles.chipSelected]}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                        >
                            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{o.label}</Text>
                        </Pressable>
                    );
                })}
            </View>

            {value.payFrequency === "semi_monthly" ? (
                <>
                    <TextField
                        label="First payday (day of the month)"
                        placeholder="15"
                        value={value.payDay1}
                        onChangeText={(t) => set({ payDay1: t })}
                        keyboardType="number-pad"
                        autoCapitalize="none"
                    />
                    <TextField
                        label="Second payday (day of the month)"
                        placeholder="30"
                        value={value.payDay2}
                        onChangeText={(t) => set({ payDay2: t })}
                        keyboardType="number-pad"
                        autoCapitalize="none"
                    />
                    <AppText variant="label" color="textSecondary">
                        Enter your income above as the total for the whole month, not per payday.
                    </AppText>
                </>
            ) : null}

            {value.payFrequency === "monthly" ? (
                <TextField
                    label="Payday (day of the month)"
                    placeholder="30"
                    value={value.payDay1}
                    onChangeText={(t) => set({ payDay1: t })}
                    keyboardType="number-pad"
                    autoCapitalize="none"
                />
            ) : null}

            {value.payFrequency === "irregular" ? (
                <>
                    <AppText variant="label" color="textSecondary">
                        Enter your usual monthly income above. We will treat it as an estimate. If you
                        can, add your worst and best month, so the advice can check how often a payment
                        would fit.
                    </AppText>
                    <TextField
                        label="Worst month (₱, optional)"
                        placeholder="e.g. 8000"
                        value={value.incomeLow}
                        onChangeText={(t) => set({ incomeLow: t })}
                        keyboardType="decimal-pad"
                        autoCapitalize="none"
                    />
                    <TextField
                        label="Best month (₱, optional)"
                        placeholder="e.g. 32000"
                        value={value.incomeHigh}
                        onChangeText={(t) => set({ incomeHigh: t })}
                        keyboardType="decimal-pad"
                        autoCapitalize="none"
                    />
                </>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { gap: spacing.md },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    chip: {
        minHeight: layout.controlHeightSmall,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: layout.borderWidth,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
    },
    chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { ...textStyles.label, color: colors.text },
    chipTextSelected: { color: colors.textOnPrimary },
});