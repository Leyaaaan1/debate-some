import { API_URL } from "./config";
import type { DebateResult, Purchase } from "./types";

export async function requestDebate(purchase: Purchase): Promise<DebateResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);
    try {
        const res = await fetch(`${API_URL}/debate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(purchase),
            signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error ?? "Something went wrong.");
        return data as DebateResult;
    } finally {
        clearTimeout(timer);
    }
}