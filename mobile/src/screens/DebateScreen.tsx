import { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSQLiteContext } from "expo-sqlite";
import { AppText, Button, Notice } from "@/components";
import { loadFinance } from "@/db/financeRepo";
import {
  requestDebate,
  requestTurn,
  requestVerdict,
  type HistoryItem,
} from "@/services/debateService";
import { agentColors, colors, layout, radius, spacing, textStyles, verdictColors } from "@/theme";
import type { Agent, DebateMessage, Purchase, Verdict } from "@/types";
import type { ReviewedItem } from "./upload/items";

type Props = {
  items: ReviewedItem[];
  onBack: () => void;
};

type Entry = {
  id: string;
  side: "left" | "right";
  agent?: Agent | "advisor";
  stage?: string;
  text: string;
};

type Step =
    | "purpose"
    | "payment"
    | "monthly"
    | "months"
    | "loading"
    | "revealing"
    | "chat"
    | "done"
    | "error";

const AGENT_LABEL: Record<Agent | "advisor", string> = {
  advocate: "Advocate",
  skeptic: "Skeptic",
  advisor: "Advisor",
};

// How many times the user can jump in. Keeps the chat focused and the model calls low.
const MAX_TURNS = 4;

const VERDICT_LABEL = { BUY: "Buy it", WAIT: "Wait", DONT_BUY: "Don't buy" } as const;

const num = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? v : null;

// Reads the reviewed item without assuming more than name / price / quantity.
function readItem(item: ReviewedItem | undefined) {
  const r = (item ?? {}) as unknown as Record<string, unknown>;
  const unit = num(r.price) ?? 0;
  const qty = num(r.quantity) ?? 1;
  return {
    name: String(r.name ?? "this item"),
    total: unit * (qty > 0 ? qty : 1),
  };
}

function avatarStyle(agent: Entry["agent"]) {
  if (agent === "advocate") return { backgroundColor: colors.accent };
  if (agent === "skeptic") return { backgroundColor: colors.textSecondary };
  return { backgroundColor: colors.primary };
}

function TypingDots() {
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
      <View style={styles.dotsRow}>
        {dots.map((d, i) => (
            <Animated.View key={i} style={[styles.dot, { opacity: d }]} />
        ))}
      </View>
  );
}

function Avatar({ agent }: { agent: Entry["agent"] }) {
  return (
      <View style={[styles.avatar, avatarStyle(agent)]}>
        <Text style={styles.avatarText}>{AGENT_LABEL[agent ?? "advisor"].charAt(0)}</Text>
      </View>
  );
}

function Bubble({ entry }: { entry: Entry }) {
  if (entry.side === "right") {
    return (
        <View style={[styles.row, styles.rowRight]}>
          <View style={[styles.bubble, styles.bubbleMine]}>
            <Text style={styles.mineText}>{entry.text}</Text>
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
      <View style={[styles.row, styles.rowLeft]}>
        <Avatar agent={agent} />
        <View style={styles.leftColumn}>
          <AppText variant="label" color="textSecondary">
            {AGENT_LABEL[agent]}
            {entry.stage ? ` · ${entry.stage}` : ""}
          </AppText>
          <View style={[styles.bubble, styles.bubbleTheirs, { backgroundColor: tone.bg }]}>
            <Text style={[textStyles.body, { color: tone.fg }]}>{entry.text}</Text>
          </View>
        </View>
      </View>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
      <View style={styles.listBlock}>
        <AppText variant="label" color="textSecondary">
          {title}
        </AppText>
        {items.map((t, i) => (
            <View key={i} style={styles.listRow}>
              <Text style={styles.bullet}>•</Text>
              <View style={styles.flex}>
                <AppText variant="body">{t}</AppText>
              </View>
            </View>
        ))}
      </View>
  );
}

function VerdictCard({ verdict }: { verdict: Verdict }) {
  const tone = verdictColors[verdict.verdict];
  return (
      <View style={styles.verdictCard}>
        <View style={[styles.verdictBadge, { backgroundColor: tone.bg }]}>
          <Text style={[textStyles.subheading, { color: tone.fg }]}>
            {VERDICT_LABEL[verdict.verdict]}
          </Text>
          <Text style={[textStyles.label, { color: tone.fg }]}>
            {verdict.confidence} confidence
          </Text>
        </View>
        <AppText variant="body">{verdict.summary}</AppText>
        <List title="Reasons to buy" items={verdict.reasonsFor} />
        <List title="Reasons not to" items={verdict.reasonsAgainst} />
        <List title="Missing information" items={verdict.missingInfo} />
        {verdict.wouldChangeIf ? (
            <View style={styles.listBlock}>
              <AppText variant="label" color="textSecondary">
                This would change if
              </AppText>
              <AppText variant="body">{verdict.wouldChangeIf}</AppText>
            </View>
        ) : null}
      </View>
  );
}

export function DebateScreen({ items, onBack }: Props) {
  const db = useSQLiteContext();
  const item = readItem(items[0]);
  const extraItems = Math.max(items.length - 1, 0);

  const nextId = useRef(0);
  const makeId = () => `local-${nextId.current++}`;

  const [entries, setEntries] = useState<Entry[]>([
    {
      id: "intro",
      side: "left",
      agent: "advisor",
      text: `Let's talk about "${item.name}". What do you need it for?`,
    },
  ]);
  const [pending, setPending] = useState<DebateMessage[]>([]);
  // The message being "typed" right now, and how many of its words are visible.
  const [current, setCurrent] = useState<DebateMessage | null>(null);
  const [shown, setShown] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [step, setStep] = useState<Step>("purpose");
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const scrollRef = useRef<ScrollView>(null);

  // What the server needs to continue the chat. The app keeps it; the server stores nothing.
  const purchaseRef = useRef<Purchase | null>(null);
  const historyRef = useRef<HistoryItem[]>([]);
  const verdictRef = useRef<Verdict | null>(null); // the verdict from the first round
  const retryRef = useRef<(() => void) | null>(null);
  const [turnsUsed, setTurnsUsed] = useState(0);

  // What the user told us in the chat.
  const answers = useRef<{ purpose: string; monthly: number | null; months: number | null }>({
    purpose: "",
    monthly: null,
    months: null,
  });

  const say = (text: string) =>
      setEntries((list) => [...list, { id: makeId(), side: "left", agent: "advisor", text }]);
  const reply = (text: string) =>
      setEntries((list) => [...list, { id: makeId(), side: "right", text }]);

  const startDebate = async (payment: "cash" | "installment") => {
    setStep("loading");
    setError(null);
    setVerdict(null);
    try {
      const finance = await loadFinance(db);
      const income = finance.incomes.reduce((s, i) => s + i.amount, 0);
      const obligations =
          finance.expenses.reduce((s, e) => s + e.amount, 0) +
          finance.bills.reduce((s, b) => s + b.amount, 0) +
          finance.loans.reduce((s, l) => s + l.monthlyPayment, 0);

      const purchase: Purchase = {
        item: item.name,
        purpose: answers.current.purpose,
        price: item.total,
        payment,
        monthly: payment === "installment" ? answers.current.monthly : null,
        months: payment === "installment" ? answers.current.months : null,
        income: income > 0 ? income : null,
        savings: finance.savings,
        expenses: obligations > 0 ? obligations : null,
      };

      const result = await requestDebate(purchase);
      purchaseRef.current = purchase;
      verdictRef.current = result.verdict; // shown only when the user asks for it
      historyRef.current = result.messages.map((m) => ({ role: m.agent, text: m.text }));
      setCurrent(null);
      setPending(result.messages);
      setStep("revealing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      retryRef.current = () => startDebate(payment);
      setStep("error");
    }
  };

  // The user jumped in: both advisers reply to them.
  const sendTurn = async (text: string) => {
    const purchase = purchaseRef.current;
    if (!purchase) return;
    setStep("loading");
    setError(null);
    try {
      const result = await requestTurn(purchase, historyRef.current, text);
      historyRef.current = [
        ...historyRef.current,
        { role: "user", text },
        ...result.messages.map((m) => ({ role: m.agent, text: m.text })),
      ];
      setTurnsUsed((n) => n + 1);
      setCurrent(null);
      setPending(result.messages);
      setStep("revealing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      retryRef.current = () => sendTurn(text);
      setStep("error");
    }
  };

  // Final verdict. With no interjections the first-round verdict is still valid, so reuse it.
  const loadVerdict = async () => {
    if (turnsUsed === 0 && verdictRef.current) {
      setVerdict(verdictRef.current);
      setStep("done");
      return;
    }
    const purchase = purchaseRef.current;
    if (!purchase) return;
    setStep("loading");
    setError(null);
    try {
      const result = await requestVerdict(purchase, historyRef.current);
      setVerdict(result.verdict);
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      retryRef.current = loadVerdict;
      setStep("error");
    }
  };

  const getVerdict = () => {
    reply("Give me the final verdict.");
    loadVerdict();
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;

    if (step === "purpose") {
      answers.current.purpose = text;
      reply(text);
      setInput("");
      say("How will you pay for it?");
      setStep("payment");
      return;
    }

    if (step === "chat") {
      reply(text);
      setInput("");
      sendTurn(text);
      return;
    }

    const value = Number(text.replace(/,/g, ""));
    if (!Number.isFinite(value) || value <= 0) {
      reply(text);
      setInput("");
      say("Please enter a number, like 2500.");
      return;
    }

    if (step === "monthly") {
      answers.current.monthly = value;
      reply(`₱${value.toLocaleString("en-US")} per month`);
      setInput("");
      say("For how many months?");
      setStep("months");
      return;
    }

    if (step === "months") {
      answers.current.months = Math.round(value);
      reply(`${Math.round(value)} months`);
      setInput("");
      startDebate("installment");
    }
  };

  const chooseCash = () => {
    reply("Cash");
    startDebate("cash");
  };

  const chooseInstallment = () => {
    reply("Installment");
    say("How much is the monthly payment (₱)?");
    setStep("monthly");
  };

  const retry = () => retryRef.current?.();

  // A: pick the next message. Show typing dots for a moment, then start it.
  useEffect(() => {
    if (step !== "revealing" || current) return;
    if (pending.length === 0) {
      setStep("chat"); // the user can jump in, or ask for the verdict
      return;
    }
    const timer = setTimeout(() => {
      setCurrent(pending[0]);
      setPending(pending.slice(1));
      setShown(1);
    }, 700);
    return () => clearTimeout(timer);
  }, [step, pending, current]);

  // B: reveal the current message one word at a time.
  useEffect(() => {
    if (!current) return;
    const words = current.text.split(/\s+/).filter(Boolean);

    if (shown >= words.length) {
      // Finished: move it into the chat history.
      const timer = setTimeout(() => {
        setEntries((list) => [
          ...list,
          {
            id: current.id,
            side: "left",
            agent: current.agent,
            stage: current.stage,
            text: current.text,
          },
        ]);
        setCurrent(null);
      }, 250);
      return () => clearTimeout(timer);
    }

    // Pause a little longer after punctuation so it reads naturally.
    const last = words[shown - 1] ?? "";
    const delay = /[.!?]$/.test(last) ? 380 : /[,;:]$/.test(last) ? 200 : 55;
    const timer = setTimeout(() => setShown((n) => n + 1), delay);
    return () => clearTimeout(timer);
  }, [current, shown]);

  const streamingEntry: Entry | null = current
      ? {
        id: current.id,
        side: "left",
        agent: current.agent,
        stage: current.stage,
        text: current.text.split(/\s+/).filter(Boolean).slice(0, shown).join(" "),
      }
      : null;

  const typingAgent: Entry["agent"] = pending[0] ? pending[0].agent : "advisor";
  const showTyping = step === "loading" || (step === "revealing" && !current);
  const turnsLeft = MAX_TURNS - turnsUsed;
  const showComposer =
      step === "purpose" ||
      step === "monthly" ||
      step === "months" ||
      (step === "chat" && turnsLeft > 0);

  return (
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.header}>
            <Pressable onPress={onBack} hitSlop={12} accessibilityLabel="Go back">
              <Text style={styles.back}>‹</Text>
            </Pressable>
            <View style={styles.flex}>
              <AppText variant="subheading">{item.name}</AppText>
              <AppText variant="label" color="textSecondary">
                {extraItems > 0
                    ? `Debating the first item (${extraItems} more not included yet)`
                    : "Should you buy it? Let's argue it out."}
              </AppText>
            </View>
          </View>

          <ScrollView
              ref={scrollRef}
              style={styles.flex}
              contentContainerStyle={styles.messages}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: step !== "revealing" })}
              keyboardShouldPersistTaps="handled"
          >
            {entries.map((e) => (
                <Bubble key={e.id} entry={e} />
            ))}

            {streamingEntry ? <Bubble entry={streamingEntry} /> : null}

            {showTyping ? (
                <View style={[styles.row, styles.rowLeft]}>
                  <Avatar agent={typingAgent} />
                  <View style={[styles.bubble, styles.bubbleTheirs, styles.typingBubble]}>
                    <TypingDots />
                  </View>
                </View>
            ) : null}

            {step === "done" && verdict ? <VerdictCard verdict={verdict} /> : null}
          </ScrollView>

          {step === "payment" ? (
              <View style={styles.quickReplies}>
                <Pressable style={styles.chip} onPress={chooseCash}>
                  <Text style={styles.chipText}>Cash</Text>
                </Pressable>
                <Pressable style={styles.chip} onPress={chooseInstallment}>
                  <Text style={styles.chipText}>Installment</Text>
                </Pressable>
              </View>
          ) : null}

          {step === "chat" ? (
              <View style={styles.quickReplies}>
                <Pressable style={styles.chip} onPress={getVerdict}>
                  <Text style={styles.chipText}>Get final verdict</Text>
                </Pressable>
              </View>
          ) : null}

          {showComposer ? (
              <View style={styles.composer}>
                <TextInput
                    style={styles.input}
                    value={input}
                    onChangeText={setInput}
                    placeholder={
                      step === "purpose"
                          ? "e.g. For school and work"
                          : step === "chat"
                              ? `Jump in… (${turnsLeft} left)`
                              : step === "monthly"
                                  ? "Monthly payment in ₱"
                                  : "Number of months"
                    }
                    placeholderTextColor={colors.textMuted}
                    keyboardType={
                      step === "purpose" || step === "chat"
                          ? "default"
                          : step === "months"
                              ? "number-pad"
                              : "decimal-pad"
                    }
                    multiline={step === "purpose" || step === "chat"}
                    returnKeyType="send"
                    onSubmitEditing={handleSend}
                />
                <Pressable
                    onPress={handleSend}
                    disabled={!input.trim()}
                    style={[styles.send, !input.trim() && styles.sendDisabled]}
                    accessibilityLabel="Send"
                >
                  <Text style={styles.sendText}>↑</Text>
                </Pressable>
              </View>
          ) : null}

          {step === "error" ? (
              <View style={styles.footer}>
                {error ? <Notice tone="error">{error}</Notice> : null}
                <View style={styles.footerRow}>
                  <Button label="Back" variant="secondary" onPress={onBack} style={styles.footerBack} />
                  <Button label="Try again" onPress={retry} style={styles.footerNext} />
                </View>
              </View>
          ) : null}

          {step === "done" ? (
              <View style={styles.footer}>
                <Button label="Back to items" variant="secondary" onPress={onBack} />
              </View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  messages: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  rowLeft: { justifyContent: "flex-start" },
  rowRight: { justifyContent: "flex-end" },
  leftColumn: { flexShrink: 1, maxWidth: "82%", gap: 2 },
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
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
    maxWidth: "82%",
  },
  mineText: { ...textStyles.body, color: colors.textOnPrimary },
  dotsRow: { flexDirection: "row", gap: 5, paddingVertical: 6, paddingHorizontal: 4 },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.textMuted },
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
  footer: { padding: spacing.lg, gap: spacing.md },
  footerRow: { flexDirection: "row", gap: spacing.md },
  footerBack: { flex: 1 },
  footerNext: { flex: 2 },
});