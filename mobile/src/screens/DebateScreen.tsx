import { useEffect, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSQLiteContext } from "expo-sqlite";
import { Button, Notice } from "@/components";
import type { ComponentRef } from "react";
import {
  requestDebate,
  requestTurn,
  requestVerdict,
  type HistoryItem,
} from "@/services/debateService";
import { loadFinanceSnapshot } from "@/services/financeSnapshot";
import { colors } from "@/theme";
import type { DebateMessage, Purchase, Verdict } from "@/types";
import { ArenaHeader } from "./debate/ArenaHeader";
import { Bubble, VerdictCard, type Entry } from "./debate/ChatParts";
import { DialogueBox, type DialogueAction } from "./debate/DialogueBox";
import { arenaStyles as styles } from "./debate/arenaStyles";
import { useChatScroll } from "./debate/useChatScroll";
import type { ReviewedItem } from "./upload/items";
import { AppText } from "@/components";
import {BanigStrip} from "@/components/vintage/Ornaments";
import { loadMemory, saveDebateResult, type PurchaseWithMemory } from "@/db/decisionRepo";

type Props = {
  items: ReviewedItem[];
  onBack: () => void;
  onDone?: () => void;
};

type Step =
    | "purpose"
    | "payment"
    | "monthly"
    | "months"
    | "dueday"
    | "loading"
    | "revealing"
    | "chat"
    | "done"
    | "error";

// How many times the user can jump in. Keeps the chat focused and the model calls low.
const MAX_TURNS = 4;

// The typing dots show this long before an adviser starts writing.
const TYPING_DELAY_MS = 1100;
// Typewriter pacing (tune these to taste)
const WORD_MS = 180; // normal word
const COMMA_MS = 380; // after , ; :
const SENTENCE_MS = 700; // after . ! ?
const LINGER_MS = 1200; // pause after a message finishes, before the next one starts

const num = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? v : null;

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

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

export function DebateScreen({ items, onBack, onDone }: Props) {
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
      text: `Court is in session. Case: "${item.name}". What do you need it for?`,
    },
  ]);
  const [pending, setPending] = useState<DebateMessage[]>([]);
  // The message being "typed" right now, and how many of its words are visible.
  const [current, setCurrent] = useState<DebateMessage | null>(null);
  const [shown, setShown] = useState(0);
  const [showAll, setShowAll] = useState(false); // show the full conversation history
  const [verdict, setVerdict] = useState<Verdict | null>(null);  const [step, setStep] = useState<Step>("purpose");
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  // What the server needs to continue the chat. The app keeps it; the server stores nothing.
  const purchaseRef = useRef<PurchaseWithMemory | null>(null);
  const historyRef = useRef<HistoryItem[]>([]);
  const verdictRef = useRef<Verdict | null>(null); // the verdict from the first round
  const retryRef = useRef<(() => void) | null>(null);
  const savedVerdictRef = useRef<Verdict | null>(null);
  useEffect(() => {
    const purchase = purchaseRef.current;
    if (!verdict || !purchase || savedVerdictRef.current === verdict) return;
    savedVerdictRef.current = verdict;
    saveDebateResult(db, purchase, verdict).catch(() => {}); // never block the screen
  }, [verdict, db]);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [turnsUsed, setTurnsUsed] = useState(0);

  useEffect(() => {
    if (step === "done") onDone?.();
  }, [step]);

  useEffect(() => {
    console.log("DebateScreen mounted");
    return () => console.log("DebateScreen unmounted");
  }, []);

  // What the user told us in the chat.
  const answers = useRef<{
    purpose: string;
    monthly: number | null;
    months: number | null;
    dueDay: number | null;
  }>({
    purpose: "",
    monthly: null,
    months: null,
    dueDay: null,
  });


  // ----- Tap to fast-forward -----
  // A tap on the chat shows the rest of the message that is being typed right now.
  // The conversation keeps going by itself either way.
  const handleTap = () => {
    if (step !== "revealing" || !current) return;
    setShown(wordCount(current.text));
  };

  const scroll = useChatScroll({ onTap: handleTap });

  const say = (text: string) =>
      setEntries((list) => [...list, { id: makeId(), side: "left", agent: "advisor", text }]);
  const reply = (text: string) => {
    setEntries((list) => [...list, { id: makeId(), side: "right", text }]);
    scroll.followLatest(); // the user acted, so go back to the latest message
  };

  const startDebate = async (payment: "cash" | "installment") => {
    setStep("loading");
    setError(null);
    setVerdict(null);
    try {
      const finance = await loadFinanceSnapshot(db);

      const purchase: Purchase = {
        item: item.name,
        purpose: answers.current.purpose,
        price: item.total,
        payment,
        monthly: payment === "installment" ? answers.current.monthly : null,
        months: payment === "installment" ? answers.current.months : null,
        installmentDueDay: payment === "installment" ? answers.current.dueDay : null,
        income: finance.income,
        incomeLow: finance.incomeLow,
        incomeHigh: finance.incomeHigh,
        savings: finance.savings,
        expenses: finance.expenses,
        emergencyFund: finance.emergencyFund,
        payFrequency: finance.payFrequency,
        payDays: finance.payDays,
      };

      // The user's past decisions (kept on this phone) let the advisers notice patterns.
      // If they cannot be read, the debate still goes ahead without them.
      const memory = await loadMemory(db).catch(() => null);
      const purchaseWithMemory: PurchaseWithMemory = memory ? { ...purchase, memory } : purchase;

      const result = await requestDebate(purchaseWithMemory);
      purchaseRef.current = purchaseWithMemory;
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
      if (result.purchase) purchaseRef.current = result.purchase;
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
    reply("Sulit ba 'to?");
    loadVerdict();
  };

  // Tapping a chip is the same as typing that message.
  const sendQuick = (text: string) => {
    if (step !== "chat" || MAX_TURNS - turnsUsed <= 0) return;
    Keyboard.dismiss();
    reply(text);
    setInput("");
    sendTurn(text);
  };

  const quickReplies =
      purchaseRef.current?.payment === "installment"
          ? ["Paano kung cash na lang?", "Paano kung hintayin ko ang sahod?", "May mas mura ba?"]
          : ["Paano kung mag-ipon muna ako?", "Paano kung hintayin ko ang sahod?", "May mas mura ba?"];

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    Keyboard.dismiss();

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
      say("Which day of the month is the payment due? You can skip this.");
      setStep("dueday");
      return;
    }

    if (step === "dueday") {
      const day = Math.round(value);
      reply(`Day ${day}`);
      setInput("");
      if (day > 31) {
        say("Please enter a day from 1 to 31.");
        return;
      }
      answers.current.dueDay = day;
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

  const skipDueDay = () => {
    reply("Skip");
    answers.current.dueDay = null;
    startDebate("installment");
  };

  const retry = () => retryRef.current?.();
  const raiseHand = () => {
    if (step !== "revealing" || MAX_TURNS - turnsUsed <= 0) return;

    // The line being typed right now counts as said.
    if (current) {
      setEntries((list) => [
        ...list,
        { id: current.id, side: "left", agent: current.agent, stage: current.stage, text: current.text },
      ]);
    }

    // Tell the backend only what the user actually heard.
    const unseen = pending.length;
    historyRef.current = historyRef.current.slice(0, historyRef.current.length - unseen);

    setPending([]);
    setCurrent(null);
    say("Sustained! Sige, makikinig kami.");
    setStep("chat"); // shows the composer; sending goes through the existing sendTurn
    setTimeout(() => inputRef.current?.focus(), 150);
  };
  // A: start the next message. The typing dots show for a moment first.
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
    }, TYPING_DELAY_MS);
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
      }, LINGER_MS);
      return () => clearTimeout(timer);
    }

    // Pause a little longer after punctuation so it reads naturally.
    const last = words[shown - 1] ?? "";
    const delay = /[.!?]$/.test(last) ? SENTENCE_MS : /[,;:]$/.test(last) ? COMMA_MS : WORD_MS;
    const timer = setTimeout(() => setShown((n) => n + 1), delay);
    return () => clearTimeout(timer);
  }, [current, shown]);

  // ----- What the screen shows -----
  const streamingEntry: Entry | null = current
      ? {
        id: current.id,
        side: "left",
        agent: current.agent,
        stage: current.stage,
        text: current.text.split(/\s+/).filter(Boolean).slice(0, shown).join(" "),
      }
      : null;

  const typing = step === "loading" || (step === "revealing" && !current && pending.length > 0);
  const speaking = step === "revealing" && !!current;
  const streaming = speaking && !!current && shown < wordCount(current.text);

  // Who is "on stage" right now (drives the arena highlight and the dialogue speaker tab).
  const activeAgent: string | undefined =
      speaking && current
          ? current.agent
          : typing && step === "revealing"
              ? pending[0]?.agent
              : undefined;

  // By default only the current exchange is shown: your last message and everything after it.
  const lastUserIndex = entries.map((e) => e.side).lastIndexOf("right");
  const hiddenCount = Math.max(lastUserIndex, 0);
  const visibleEntries = showAll ? entries : entries.slice(hiddenCount);

  const toggleHistory = () => {
    const next = !showAll;
    setShowAll(next);
    // Expanding keeps your place (the list holds its position). Collapsing returns to the latest.
    if (!next) scroll.followLatest();
  };

  // New message or typing indicator: animate that one scroll.
  useEffect(() => {
    scroll.markNewItem();
  }, [entries.length, current?.id, typing, scroll.markNewItem]);

  const turnsLeft = MAX_TURNS - turnsUsed;
  const showComposer =
      step === "purpose" ||
      step === "monthly" ||
      step === "months" ||
      step === "dueday" ||
      (step === "chat" && turnsLeft > 0);

  // ----- Dialogue box content (display only) -----
  const idleHint: Record<Step, string> = {
    purpose: "Tell the court what you need it for.",
    payment: "How will you pay? The court wants to know.",
    monthly: "Type the monthly payment.",
    months: "Type how many months.",
    dueday: "Type the due day, or skip.",
    loading: "",
    revealing: "",
    chat:
        turnsLeft > 0
            ? "Your move. Object, or ask for the desisyon."
            : "No more objections left. Time for the desisyon.",
    done: "",
    error: "The court is in recess. Try again?",
  };

  const dialogueAgent = typing && step !== "revealing" ? "advisor" : activeAgent ?? "advisor";
  const dialogueText = streamingEntry ? streamingEntry.text : idleHint[step];

  const actions: DialogueAction[] =
      step === "payment"
          ? [
            { label: "Cash", onPress: chooseCash },
            { label: "Installment", onPress: chooseInstallment },
          ]
          : step === "dueday"
              ? [{ label: "Skip", onPress: skipDueDay }]
              : step === "chat"
                  ? [{ label: "Ano’ng desisyon?", onPress: getVerdict }]
                  : step === "revealing" && MAX_TURNS - turnsUsed > 0
                      ? [{ label: "Raise hand", onPress: raiseHand }]
                      : [];

  const compactArena = step === "done";

  return (
      <SafeAreaView style={styles.safe} edges={scroll.keyboardOpen ? ["top"] : ["top", "bottom"]}>
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <BanigStrip rows={1} size={6} />

          <View style={[styles.header, { flexDirection: "row", alignItems: "center" }]}>
            <Pressable
                onPress={onBack}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={{ paddingRight: 12 }}
            >
              <Text style={{ fontSize: 22, color: colors.primary }}>←</Text>
            </Pressable>
            <View style={styles.flex}>
              <AppText variant="subheading">{item.name}</AppText>
              <AppText variant="label" color="textSecondary">
                {extraItems > 0
                    ? `Debating the first item (${extraItems} more not included yet)`
                    : "The court is in session. Let's argue it out."}
              </AppText>
            </View>
          </View>

          {scroll.keyboardOpen ? null : (
              <View style={styles.arenaWrap}>
                <ArenaHeader
                    purchase={purchaseRef.current}
                    activeAgent={activeAgent}
                    judged={step === "done"}
                    compact={compactArena}
                />
              </View>
          )}

          {hiddenCount > 0 ? (
              <Pressable
                  onPress={toggleHistory}
                  style={styles.historyBar}
                  accessibilityRole="button"
                  accessibilityLabel={showAll ? "Hide earlier messages" : "Show full conversation"}
              >
                <AppText variant="label" color="primary">
                  {showAll ? "Hide earlier messages" : `Show full conversation (${hiddenCount} earlier)`}
                </AppText>
              </Pressable>
          ) : null}

          <View style={styles.chatArea}>
            <ScrollView
                ref={scroll.ref}
                style={styles.flex}
                contentContainerStyle={styles.messages}
                keyboardShouldPersistTaps="handled"
                maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
                {...scroll.scrollProps}
            >
              {visibleEntries.map((e) => (
                  <Bubble key={e.id} entry={e} />
              ))}

              {step === "done" && verdict ? <VerdictCard verdict={verdict} /> : null}
            </ScrollView>

            {scroll.away ? (
                <View style={styles.jumpWrap} pointerEvents="box-none">
                  <Pressable
                      onPress={scroll.followLatest}
                      style={styles.jumpButton}
                      accessibilityRole="button"
                      accessibilityLabel="Jump to the latest message"
                  >
                    <Text style={styles.jumpText}>↓ Latest</Text>
                  </Pressable>
                </View>
            ) : null}
          </View>

          {step !== "done" ? (
              <View style={styles.dock}>
                {scroll.keyboardOpen ? null : (
                    <DialogueBox
                        agent={dialogueAgent}
                        text={dialogueText}
                        typing={typing}
                        streaming={streaming}
                        actions={actions}
                        onTap={handleTap}
                    />
                )}

                {step === "chat" && turnsLeft > 0 ? (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        style={{ flexGrow: 0 }}
                        contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
                    >
                      {quickReplies.map((text) => (
                          <Pressable
                              key={text}
                              onPress={() => sendQuick(text)}
                              accessibilityRole="button"
                              style={({ pressed }) => ({
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderWidth: 1,
                                borderColor: colors.primary,
                                borderRadius: 16,
                                backgroundColor: pressed ? colors.primaryTintPressed : colors.primaryTint,
                              })}
                          >
                            <Text style={{ color: colors.primary }}>{text}</Text>
                          </Pressable>
                      ))}
                    </ScrollView>
                ) : null}

                {showComposer ? (
                    <View style={styles.composer}>
                      <TextInput
                          ref={inputRef}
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
                                        : step === "months"
                                            ? "Number of months"
                                            : "Day of the month, e.g. 5"
                          }
                          placeholderTextColor={colors.textMuted}
                          keyboardType={
                            step === "purpose" || step === "chat"
                                ? "default"
                                : step === "months" || step === "dueday"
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
                        <Text style={[styles.sendText, !input.trim() && styles.sendTextDisabled]}>↑</Text>
                      </Pressable>
                    </View>
                ) : null}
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