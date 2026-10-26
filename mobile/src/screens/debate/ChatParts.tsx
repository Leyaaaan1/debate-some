import { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";
import { AppText } from "@/components";
import { agentColors, colors, textStyles, verdictColors } from "@/theme";
import type { Agent, Verdict } from "@/types";
import { chatStyles as s } from "./styles";

export type AgentKey = Agent | "advisor";

export type Entry = {
    id: string;
    side: "left" | "right";
    agent?: AgentKey;
    stage?: string;
    text: string;
};

const AGENT_LABEL: Record<AgentKey, string> = {
    advocate: "Advocate",
    skeptic: "Skeptic",
    advisor: "Advisor",
};

export const agentLabel = (agent?: AgentKey) => AGENT_LABEL[agent ?? "advisor"];

const VERDICT_LABEL = { BUY: "Buy it", WAIT: "Wait", DONT_BUY: "Don't buy" } as const;

function avatarColor(agent?: AgentKey) {
    if (agent === "advocate") return colors.accent;
    if (agent === "skeptic") return colors.textSecondary;
    return colors.primary;
}

export function TypingDots() {
    const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current;

    useEffect(() => {
        const loops = dots.map((d, i) =>
            Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 160),
                    Animated.timing(d, { toValue: 1, duration: 320, useNativeDriver: true }),
                    Animated.timing(d, { toValue: 0.3, duration: 320, useNativeDriver: true }),
                    Animated.delay((2 - i) * 160),
                ])
            )
        );
        loops.forEach((l) => l.start());
        return () => loops.forEach((l) => l.stop());
    }, [dots]);

    return (
        <View style={s.dotsRow}>
            {dots.map((d, i) => (
                <Animated.View key={i} style={[s.dot, { opacity: d }]} />
            ))}
        </View>
    );
}

export function Avatar({ agent }: { agent?: AgentKey }) {
    return (
        <View style={[s.avatar, { backgroundColor: avatarColor(agent) }]}>
            <Text style={s.avatarText}>{agentLabel(agent).charAt(0)}</Text>
        </View>
    );
}

// One chat bubble. You are on the right in the primary color; advisers are on the left.
export function Bubble({ entry }: { entry: Entry }) {
    if (entry.side === "right") {
        return (
            <View style={[s.row, s.rowRight]}>
                <View style={s.rightColumn}>
                    <AppText variant="label" color="textSecondary">
                        You
                    </AppText>
                    <View style={[s.bubble, s.bubbleMine]}>
                        <Text selectable style={s.mineText}>
                            {entry.text}
                        </Text>
                    </View>
                </View>
            </View>
        );
    }

    const agent = entry.agent ?? "advisor";
    const tone =
        agent === "advocate"
            ? agentColors.advocate
            : agent === "skeptic"
                ? agentColors.skeptic
                : { bg: colors.surfaceMuted, fg: colors.text };

    return (
        <View style={[s.row, s.rowLeft]}>
            <Avatar agent={agent} />
            <View style={s.leftColumn}>
                <AppText variant="label" color="textSecondary">
                    {agentLabel(agent)}
                    {entry.stage ? ` · ${entry.stage}` : ""}
                </AppText>
                <View style={[s.bubble, s.bubbleTheirs, { backgroundColor: tone.bg }]}>
                    <Text selectable style={[textStyles.body, { color: tone.fg }]}>
                        {entry.text}
                    </Text>
                </View>
            </View>
        </View>
    );
}

export function TypingBubble({ agent }: { agent?: AgentKey }) {
    return (
        <View style={[s.row, s.rowLeft]}>
            <Avatar agent={agent} />
            <View style={[s.bubble, s.bubbleTheirs, s.typingBubble]}>
                <TypingDots />
            </View>
        </View>
    );
}

function List({ title, items }: { title: string; items: string[] }) {
    if (items.length === 0) return null;
    return (
        <View style={s.listBlock}>
            <AppText variant="label" color="textSecondary">
                {title}
            </AppText>
            {items.map((t, i) => (
                <View key={i} style={s.listRow}>
                    <Text style={s.bullet}>•</Text>
                    <View style={s.flex}>
                        <AppText variant="body">{t}</AppText>
                    </View>
                </View>
            ))}
        </View>
    );
}

export function VerdictCard({ verdict }: { verdict: Verdict }) {
    const tone = verdictColors[verdict.verdict];
    return (
        <View style={s.verdictCard}>
            <View style={[s.verdictBadge, { backgroundColor: tone.bg }]}>
                <Text style={[textStyles.subheading, { color: tone.fg }]}>
                    {VERDICT_LABEL[verdict.verdict]}
                </Text>
                <Text style={[textStyles.label, { color: tone.fg }]}>{verdict.confidence} confidence</Text>
            </View>
            <AppText variant="body">{verdict.summary}</AppText>
            <List title="Reasons to buy" items={verdict.reasonsFor} />
            <List title="Reasons not to" items={verdict.reasonsAgainst} />
            <List title="Missing information" items={verdict.missingInfo} />
            {verdict.wouldChangeIf ? (
                <View style={s.listBlock}>
                    <AppText variant="label" color="textSecondary">
                        This would change if
                    </AppText>
                    <AppText variant="body">{verdict.wouldChangeIf}</AppText>
                </View>
            ) : null}
        </View>
    );
}