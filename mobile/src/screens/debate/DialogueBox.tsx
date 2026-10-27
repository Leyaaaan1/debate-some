import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, layout, palette, paper, radius, spacing, textStyles, vintageFonts } from "@/theme";
import {PaperPanel} from "@/components/vintage/Ornaments";

export type DialogueAction = {
    label: string;
    onPress: () => void;
    disabled?: boolean;
};

type Props = {
    agent?: string; // "advocate" | "skeptic" | "judge" | "advisor"
    text: string; // the part of the line that is visible right now
    typing: boolean; // show the "…" dots instead of text
    streaming: boolean; // text is still being typed (shows the caret, tap fast-forwards)
    actions?: DialogueAction[];
    onTap?: () => void;
};

const SPEAKERS: Record<string, { label: string; bg: string }> = {
    advisor: { label: "ADVISER", bg: colors.primary },
    advocate: { label: "ADVOCATE", bg: palette.green700 },
    skeptic: { label: "SKEPTIC", bg: colors.textSecondary },
    judge: { label: "JUDGE", bg: colors.warning },
};

const speakerOf = (agent?: string) =>
    (agent && SPEAKERS[agent]) || { label: (agent ?? "ADVISER").toUpperCase(), bg: colors.primary };

function Blink({ children, style }: { children: string; style?: object }) {
    const o = useRef(new Animated.Value(1)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(o, { toValue: 0, duration: 450, useNativeDriver: true }),
                Animated.timing(o, { toValue: 1, duration: 450, useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [o]);
    return <Animated.Text style={[style, { opacity: o }]}>{children}</Animated.Text>;
}

function TypingDots() {
    const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.25))).current;
    useEffect(() => {
        const loops = dots.map((v, i) =>
            Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 180),
                    Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: true }),
                    Animated.timing(v, { toValue: 0.25, duration: 300, useNativeDriver: true }),
                    Animated.delay((2 - i) * 180),
                ]),
            ),
        );
        loops.forEach((l) => l.start());
        return () => loops.forEach((l) => l.stop());
    }, [dots]);

    return (
        <View style={s.dots} accessibilityLabel="Typing">
            {dots.map((v, i) => (
                <Animated.View key={i} style={[s.dot, { opacity: v }]} />
            ))}
        </View>
    );
}

export function DialogueBox({ agent, text, typing, streaming, actions = [], onTap }: Props) {
    const speaker = speakerOf(agent);

    return (
        <View style={s.wrap}>
            <View style={[s.tab, { backgroundColor: speaker.bg }]}>
                <Text style={s.tabText}>{speaker.label}</Text>
            </View>

            <PaperPanel style={s.panel} padding={spacing.md}>
                <Pressable
                    onPress={onTap}
                    disabled={!streaming}
                    accessibilityHint={streaming ? "Tap to show the rest of the message" : undefined}
                >
                    <View style={s.body}>
                        {typing ? (
                            <TypingDots />
                        ) : (
                            <Text style={s.text}>
                                {text}
                                {streaming ? "▌" : ""}
                            </Text>
                        )}
                    </View>
                    {!typing && !streaming && text ? <Blink style={s.advance}>▼</Blink> : null}
                </Pressable>

                {actions.length > 0 ? (
                    <View style={s.menu}>
                        {actions.map((action) => (
                            <Pressable
                                key={action.label}
                                onPress={action.onPress}
                                disabled={action.disabled}
                                accessibilityRole="button"
                                style={({ pressed }) => [
                                    s.action,
                                    pressed && s.actionPressed,
                                    action.disabled && s.actionDisabled,
                                ]}
                            >
                                <Text style={[s.actionText, action.disabled && s.actionTextDisabled]}>{`▶ ${action.label}`}</Text>
                            </Pressable>
                        ))}
                    </View>
                ) : null}
            </PaperPanel>
        </View>
    );
}

const s = StyleSheet.create({
    wrap: { paddingTop: 12 },
    tab: {
        position: "absolute",
        top: 0,
        left: spacing.lg,
        zIndex: 2,
        paddingHorizontal: spacing.md,
        paddingVertical: 3,
        borderRadius: radius.sm,
        borderWidth: 2,
        borderColor: paper.edge,
    },
    tabText: {
        ...textStyles.caption,
        fontFamily: vintageFonts.serif,
        fontWeight: "700",
        letterSpacing: 1.5,
        color: colors.textOnPrimary,
    },
    panel: { marginTop: 0 },
    body: { minHeight: 132, justifyContent: "flex-start", paddingTop: spacing.xs },
    text: { ...textStyles.body, fontFamily: vintageFonts.mono, color: colors.text },
    advance: {
        alignSelf: "flex-end",
        fontSize: 12,
        color: colors.primary,
    },
    dots: { flexDirection: "row", gap: spacing.sm, alignItems: "center", paddingVertical: spacing.md },
    dot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.primary },
    menu: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        marginTop: spacing.sm,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: paper.deep,
    },
    action: {
        minHeight: layout.controlHeight,
        justifyContent: "center",
        paddingHorizontal: spacing.lg,
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: radius.sm,
        backgroundColor: colors.primaryTint,
    },
    actionPressed: { backgroundColor: colors.primaryTintPressed },
    actionDisabled: { backgroundColor: colors.disabledBg, borderColor: colors.borderStrong },
    actionText: { ...textStyles.button, fontFamily: vintageFonts.mono, color: colors.primary },
    actionTextDisabled: { color: colors.disabledText },
});