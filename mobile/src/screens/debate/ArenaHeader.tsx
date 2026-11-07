import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { agentColors, colors, palette, paper, radius, spacing, textStyles, vintageFonts } from "@/theme";
import type { Purchase } from "@/types";
import {PaperPanel} from "@/components/vintage/Ornaments";

type Props = {
    purchase: Purchase | null; // purchaseRef.current (null until the debate starts)
    activeAgent?: string; // "skeptic" | "advocate" | ...
    judged: boolean; // true when the verdict is on screen
    compact: boolean; // even smaller (keyboard open or verdict showing)
};

// ---------- wallet maths (display only) ----------
const n = (v: unknown): number => {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
};
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);
const peso = (v: number) => `₱${Math.round(v).toLocaleString("en-US")}`;

type Wallet = { label: string; base: number; left: number; ratio: number; short: number };

function readWallet(p: Purchase | null): Wallet | null {
    if (!p) return null;
    const r = p as unknown as Record<string, unknown>;
    const installment = r.payment === "installment";
    const base = installment
        ? Math.max(n(r.income) - n(r.expenses), 0)
        : Math.max(n(r.savings) - n(r.emergencyFund), 0);
    const hit = installment ? n(r.monthly) : n(r.price);
    const left = base - hit;
    return {
        label: installment ? "Monthly leftover" : "Spendable savings",
        base,
        left,
        ratio: base > 0 ? clamp01(left / base) : 0,
        short: left < 0 ? -left : 0,
    };
}

const barColor = (ratio: number) =>
    ratio >= 0.5 ? palette.green500 : ratio >= 0.2 ? colors.warning : colors.danger;

// ---------- small fighter card (seal + name side by side) ----------
type FighterProps = { name: string; caption: string; quote: string; glyph: string; active: boolean; bg: string; fg: string };
function FighterCard({ name, caption, quote, glyph, active, bg, fg }: FighterProps) {
    const bob = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (!active) {
            bob.setValue(0);
            return;
        }
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(bob, { toValue: -3, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
                Animated.timing(bob, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [active, bob]);

    return (
        <View style={f.wrap}>
            <View style={f.shadow} />
            <View style={[f.card, active && f.cardOn]}>
                <Animated.View
                    style={[
                        f.seal,
                        { backgroundColor: bg, borderColor: fg },
                        active && f.sealOn,
                        { transform: [{ translateY: bob }] },
                    ]}
                >
                    <Text style={[f.glyph, { color: fg }]}>{glyph}</Text>
                </Animated.View>
                <View style={f.text}>
                    <Text style={[f.name, active && f.nameOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                        {name}
                    </Text>
                    <Text style={[f.caption, active && f.captionOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                        {active ? quote : caption}
                    </Text>
                </View>
            </View>
        </View>
    );
}

// ---------- VS badge (gentle pulse) ----------
function VsBadge() {
    const pulse = useRef(new Animated.Value(1)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1.12, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [pulse]);

    return (
        <Animated.View style={[v.badge, { transform: [{ scale: pulse }] }]} accessibilityLabel="Versus">
            <Text style={v.text}>VS</Text>
        </Animated.View>
    );
}

// ---------- wallet health bar ----------
function WalletBar({ wallet, slim }: { wallet: Wallet | null; slim?: boolean }) {
    const ratio = wallet ? wallet.ratio : 1;
    const pct = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.timing(pct, {
            toValue: ratio,
            duration: 900,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false, // animating width
        }).start();
    }, [ratio, pct]);

    const width = pct.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

    return (
        <View style={w.wrap}>
            <View style={w.row}>
                <Text style={w.hp}>HP</Text>
                <View style={w.track}>
                    <Animated.View style={[w.fill, { width, backgroundColor: barColor(ratio) }]} />
                    <View style={w.ticks} pointerEvents="none">
                        {Array.from({ length: 10 }).map((_, i) => (
                            <View key={i} style={[w.tick, i === 9 && w.tickLast]} />
                        ))}
                    </View>
                </View>
            </View>
            {slim ? null : (
                <Text style={[w.numbers, wallet && wallet.short > 0 && w.numbersBad]} numberOfLines={1}>
                    {!wallet
                        ? "Wallet health: waiting for the numbers…"
                        : wallet.short > 0
                            ? `${wallet.label}: short by ${peso(wallet.short)}`
                            : `${wallet.label}: ${peso(wallet.base)} → ${peso(wallet.left)}`}
                </Text>
            )}
        </View>
    );
}

function Seal({ glyph, bg, fg, active }: { glyph: string; bg: string; fg: string; active: boolean }) {
    return (
        <View style={[c.seal, { backgroundColor: bg, borderColor: fg }, active && c.sealOn]}>
            <Text style={[c.glyph, { color: fg }]}>{glyph}</Text>
        </View>
    );
}

// ---------- the arena ----------
export function ArenaHeader({ purchase, activeAgent, judged, compact }: Props) {
    const wallet = readWallet(purchase);

    if (compact) {
        return (
            <PaperPanel tone="deep" padding={spacing.sm}>
                <View style={c.row}>
                    <Seal glyph="?" bg={agentColors.skeptic.bg} fg={palette.green900} active={activeAgent === "skeptic"} />
                    <Seal glyph="!" bg={agentColors.advocate.bg} fg={agentColors.advocate.fg} active={activeAgent === "advocate"} />
                    <Seal glyph="⚖" bg={colors.warningTint} fg={colors.warning} active={judged} />
                    <View style={c.bar}>
                        <WalletBar wallet={wallet} slim />
                    </View>
                </View>
            </PaperPanel>
        );
    }

    return (
        <PaperPanel tone="deep" padding={spacing.sm}>
            <View style={a.stack}>
                <View style={a.row}>
                    <FighterCard
                        name="SKEPTIC"
                        caption="Team Tipid"
                        quote="“Objection!”"
                        glyph="?"
                        active={activeAgent === "skeptic"}
                        bg={colors.surfaceMuted}
                        fg={palette.green900}
                    />
                    <VsBadge />
                    <FighterCard
                        name="ADVOCATE"
                        caption="Team Deserve"
                        quote="“Your Honor…”"
                        glyph="!"
                        active={activeAgent === "advocate"}
                        bg={agentColors.advocate.bg}
                        fg={agentColors.advocate.fg}
                    />
                </View>

                <View style={a.row}>
                    <Seal glyph="⚖" bg={colors.warningTint} fg={colors.warning} active={judged} />
                    <View style={a.flex}>
                        <WalletBar wallet={wallet} />
                    </View>
                </View>
            </View>
        </PaperPanel>
    );
}

const f = StyleSheet.create({
    wrap: { flex: 1 },
    shadow: {
        position: "absolute",
        top: 2,
        left: 2,
        right: -2,
        bottom: -2,
        backgroundColor: colors.primary,
        borderRadius: radius.sm,
    },
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.sm,
        backgroundColor: paper.light,
        borderWidth: 2,
        borderColor: colors.borderStrong,
        borderRadius: radius.sm,
    },
    seal: {
        width: 36,
        height: 36,
        borderRadius: radius.pill,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
    },
    glyph: { fontSize: 18, lineHeight: 22, fontFamily: vintageFonts.serif, fontWeight: "700" },
    text: { flex: 1 },
    name: { ...textStyles.caption, fontFamily: vintageFonts.serif, fontWeight: "700", letterSpacing: 0.5, color: colors.text },
    caption: { ...textStyles.caption, fontFamily: vintageFonts.serif, fontStyle: "italic", color: colors.textSecondary },
    captionOn: { fontFamily: vintageFonts.mono, fontStyle: "normal", color: colors.textOnPrimary },
    nameOn: { color: colors.textOnPrimary },
    cardOn: { backgroundColor: palette.green800, borderColor: palette.green500 },
    sealOn: { backgroundColor: paper.light, borderColor: palette.green500 },
});

const v = StyleSheet.create({
    badge: {
        width: 30,
        height: 30,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        borderWidth: 2,
        borderColor: paper.edge,
        alignItems: "center",
        justifyContent: "center",
    },
    text: { fontSize: 11, lineHeight: 14, fontFamily: vintageFonts.serif, fontWeight: "700", color: colors.textOnPrimary },
});

const w = StyleSheet.create({
    wrap: { gap: 2 },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    hp: { ...textStyles.caption, fontFamily: vintageFonts.mono, fontWeight: "700", color: colors.primary },
    track: {
        flex: 1,
        height: 14,
        backgroundColor: paper.light,
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: radius.sm,
        overflow: "hidden",
    },
    fill: { height: "100%" },
    ticks: {  flexDirection: "row" },
    tick: { flex: 1, borderRightWidth: 1, borderRightColor: paper.edge },
    tickLast: { borderRightWidth: 0 },
    numbers: { ...textStyles.caption, fontFamily: vintageFonts.mono, color: colors.textSecondary },
    numbersBad: { color: colors.danger },
});

const a = StyleSheet.create({
    stack: { gap: spacing.sm },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    flex: { flex: 1 },
});

const c = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    seal: {
        width: 30,
        height: 30,
        borderRadius: radius.pill,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
    },
    sealOn: { transform: [{ scale: 1.15 }], borderWidth: 3 },
    glyph: { fontSize: 15, lineHeight: 18, fontFamily: vintageFonts.serif, fontWeight: "700" },
    bar: { flex: 1, marginLeft: spacing.xs },
});