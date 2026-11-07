// Calls the debate endpoints. Save as src/services/debateService.ts
import type { DebateMessage, DebateResult, Purchase, Verdict } from "@/types";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "";
const TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN ?? "";
const TIMEOUT_MS = 60_000; // each call asks the model, so give it time

export type HistoryItem = { role: "user" | "advocate" | "skeptic"; text: string };

// Leave out empty fields so the server sees them as "not provided".
const clean = (purchase: Purchase) =>
    Object.fromEntries(Object.entries(purchase).filter(([, v]) => v !== null && v !== undefined));

async function post<T>(path: string, body: unknown): Promise<T> {
  if (!API_URL) {
    throw new Error("EXPO_PUBLIC_API_URL is not set. Add it to .env and restart with `npx expo start -c`.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      if (res.status === 429) throw new Error("Too many requests. Wait a minute and try again.");
      if (res.status === 401) throw new Error("The server rejected the app token.");
      const detail =
          data && typeof data === "object" && "error" in data ? String((data as any).error) : "";
      throw new Error(detail || `Server error (${res.status}).`);
    }
    if (!data) throw new Error("The server sent an unexpected response.");
    return data as T;
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      throw new Error("That took too long. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// First round: openings, rebuttals and a verdict.
export async function requestDebate(purchase: Purchase): Promise<DebateResult> {
  const data = await post<DebateResult>("/debate", clean(purchase));
  if (!Array.isArray(data.messages)) throw new Error("The server sent an unexpected response.");
  return data;
}

// The user said something: the advocate and the skeptic both reply.
// If the user chose a different payment plan, the server also sends back the updated purchase.
export async function requestTurn(
    purchase: Purchase,
    history: HistoryItem[],
    userMessage: string
): Promise<{ messages: DebateMessage[]; purchase?: Purchase }> {
  const data = await post<{ messages: DebateMessage[]; purchase?: Purchase }>("/debate/turn", {
    purchase: clean(purchase),
    history,
    userMessage,
  });
  if (!Array.isArray(data.messages)) throw new Error("The server sent an unexpected response.");
  // The server uses null for "not provided". Drop those so it matches the app's Purchase.
  return {
    messages: data.messages,
    purchase: data.purchase ? (clean(data.purchase) as Purchase) : undefined,
  };
}

// The user asked for the final verdict after chatting.
export async function requestVerdict(
    purchase: Purchase,
    history: HistoryItem[]
): Promise<{ verdict: Verdict }> {
  const data = await post<{ verdict: Verdict }>("/debate/verdict", {
    purchase: clean(purchase),
    history,
  });
  if (!data.verdict) throw new Error("The server sent an unexpected response.");
  return data;
}