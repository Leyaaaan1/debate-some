import { Fragment, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { requestDebate } from "../api";
import type { DebateMessage, DebateResult, Purchase, Verdict, VerdictCode } from "../types";
import { agentColors, colors, verdictColors } from "../theme";
import { styles } from "../styles/debate.styles";

const AGENTS = {
    advocate: { name: "The Advocate", icon: "🛍️", ...agentColors.advocate },
    skeptic: { name: "The Skeptic", icon: "🧐", ...agentColors.skeptic },
};
const STAGE_LABEL = { opening: "Opening arguments", rebuttal: "Rebuttals" };
const VERDICT_LABEL: Record<VerdictCode, string> = {
    BUY: "BUY",
    WAIT: "WAIT",
    DONT_BUY: "DON'T BUY",
};

function Bubble({ m }: { m: DebateMessage }) {
    const a = AGENTS[m.agent];
    return (
        <View style={[styles.row, m.agent === "skeptic" && styles.rowRight]}>
            <View style={[styles.avatar, { backgroundColor: a.bg }]}>
                <Text style={styles.avatarText}>{a.icon}</Text>
            </View>
            <View style={[styles.bubble, { backgroundColor: a.bg }]}>
                <Text style={[styles.bubbleName, { color: a.fg }]}>{a.name}</Text>
                <Text style={styles.bubbleText}>{m.text}</Text>
            </View>
        </View>
    );
}

function BulletList({ title, items }: { title: string; items: string[] }) {
    if (!items.length) return null;
    return (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>{title}</Text>
            {items.map((t, i) => (
                <Text key={i} style={styles.bullet}>
                    • {t}
                </Text>
            ))}
        </View>
    );
}

function VerdictCard({ v }: { v: Verdict }) {
    const c = verdictColors[v.verdict];
    return (
        <View style={styles.card}>
            <View style={[styles.verdictBadge, { backgroundColor: c.bg }]}>
                <Text style={[styles.verdictText, { color: c.fg }]}>{VERDICT_LABEL[v.verdict]}</Text>
            </View>
            <Text style={styles.confidence}>Confidence: {v.confidence}</Text>
            <Text style={styles.summary}>{v.summary}</Text>
            <BulletList title="Why it may be worth it" items={v.reasonsFor} />
            <BulletList title="Strongest reasons against" items={v.reasonsAgainst} />
            <BulletList title="Missing information" items={v.missingInfo} />
            {v.wouldChangeIf ? (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>What would change this</Text>
                    <Text style={styles.bullet}>{v.wouldChangeIf}</Text>
                </View>
            ) : null}
        </View>
    );
}

export default function Debate() {
    const router = useRouter();
    const { data } = useLocalSearchParams<{ data: string }>();
    const [result, setResult] = useState<DebateResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const started = useRef(false);

    async function load() {
        setError(null);
        setResult(null);
        try {
            const purchase = JSON.parse(data) as Purchase;
            setResult(await requestDebate(purchase));
        } catch (e) {
            if (e instanceof TypeError) {
                setError("Cannot reach the server. Check your Wi-Fi and that the server is running.");
            } else if (e instanceof Error && e.name === "AbortError") {
                setError("This is taking too long. Please try again.");
            } else {
                setError(e instanceof Error ? e.message : "Something went wrong.");
            }
        }
    }

    // The ref stops a double start, which would waste free-tier requests.
    useEffect(() => {
        if (started.current) return;
        started.current = true;
        load();
    }, []);

    return (
        <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
            {!result && !error && (
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.centerTitle}>The advisers are debating…</Text>
                    <Text style={styles.centerNote}>This can take up to a minute.</Text>
                </View>
            )}

            {error && (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Couldn't finish the debate</Text>
                    <Text style={styles.cardNote}>{error}</Text>
                    <Pressable style={styles.button} onPress={load}>
                        <Text style={styles.buttonText}>Try again</Text>
                    </Pressable>
                </View>
            )}

            {result && (
                <>
                    {result.messages.map((m, i) => (
                        <Fragment key={m.id}>
                            {(i === 0 || result.messages[i - 1].stage !== m.stage) && (
                                <Text style={styles.stage}>{STAGE_LABEL[m.stage]}</Text>
                            )}
                            <Bubble m={m} />
                        </Fragment>
                    ))}
                    <Text style={styles.stage}>Verdict</Text>
                    <VerdictCard v={result.verdict} />
                    <Pressable style={styles.buttonSecondary} onPress={() => router.back()}>
                        <Text style={styles.buttonSecondaryText}>Analyze another purchase</Text>
                    </Pressable>
                    <Text style={styles.footnote}>The final decision is always yours.</Text>
                </>
            )}
        </ScrollView>
    );
}