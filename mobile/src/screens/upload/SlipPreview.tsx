import { StyleSheet, Text, View } from "react-native";
import { colors, paper, spacing, textStyles, vintageFonts } from "@/theme";
import type { DraftItem } from "./items";
import {PaperPanel, Plaque} from "@/components/vintage/Ornaments";

const read = (item: DraftItem) => item as unknown as Record<string, unknown>;

const amount = (v: unknown): number => {
    const n = parseFloat(String(v ?? "").replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : 0;
};

const peso = (v: number) =>
    `₱${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const DOTS = "· ".repeat(80);

export function SlipPreview({ items }: { items: DraftItem[] }) {
    if (items.length === 0) return null;

    const rows = items.map((item, index) => {
        const r = read(item);
        const unit = amount(r.price);
        const qty = amount(r.quantity) || 1;
        const store = String(r.store ?? "").trim();
        return {
            key: String(r.key ?? index),
            name: String(r.name ?? "").trim() || "Untitled item",
            meta: `${qty} × ${peso(unit)}${store ? `  ·  ${store}` : ""}`,
            line: unit * qty,
        };
    });
    const total = rows.reduce((sum, row) => sum + row.line, 0);

    return (
        <View style={s.wrap}>
            <Plaque title="Shopping slip" caption="Resibo" />
            <PaperPanel ornate>
                {rows.map((row, i) => (
                    <View key={row.key} style={s.row}>
                        <View style={s.left}>
                            <Text style={s.name} numberOfLines={2}>
                                {i === 0 ? "★ " : ""}
                                {row.name}
                            </Text>
                            <Text style={s.meta}>{row.meta}</Text>
                        </View>
                        <Text style={s.line}>{peso(row.line)}</Text>
                    </View>
                ))}

                <Text style={s.dots} numberOfLines={1}>
                    {DOTS}
                </Text>
                <View style={s.totalRow}>
                    <Text style={s.totalLabel}>TOTAL</Text>
                    <Text style={s.totalValue}>{peso(total)}</Text>
                </View>

                <Text style={s.note}>
                    {rows.length > 1
                        ? `★ The first item goes to the debate. ${rows.length - 1} more not included yet.`
                        : "★ This item goes to the debate."}
                </Text>
            </PaperPanel>
        </View>
    );
}

const s = StyleSheet.create({
    wrap: { gap: spacing.md },
    row: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: paper.deep,
    },
    left: { flex: 1, gap: 2 },
    name: { ...textStyles.bodyStrong, fontFamily: vintageFonts.serif, color: colors.text },
    meta: { ...textStyles.label, fontFamily: vintageFonts.mono, color: colors.textSecondary },
    line: { ...textStyles.bodyStrong, fontFamily: vintageFonts.mono, color: colors.text },
    dots: { ...textStyles.label, color: paper.edge, marginTop: spacing.sm },
    totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingTop: spacing.xs },
    totalLabel: {
        ...textStyles.subheading,
        fontFamily: vintageFonts.serif,
        letterSpacing: 2,
        color: colors.primary,
    },
    totalValue: { ...textStyles.subheading, fontFamily: vintageFonts.mono, color: colors.primary },
    note: {
        ...textStyles.caption,
        fontFamily: vintageFonts.serif,
        fontStyle: "italic",
        color: colors.textSecondary,
        marginTop: spacing.md,
    },
});