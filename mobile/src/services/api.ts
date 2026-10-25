import { env } from "../config/env";

// The only file that knows how to talk to the server (URL, token, timeouts,
// error messages). Screens never call fetch directly.

function readServerError(data: unknown): string | null {
  if (data && typeof data === "object" && "error" in data) {
    const message = (data as { error: unknown }).error;
    if (typeof message === "string") return message;
  }
  return null;
}

export async function postJson<T>(path: string, body: unknown, timeoutMs = 60_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.appToken ? { "x-app-token": env.appToken } : {}),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    throw new Error(
      controller.signal.aborted
        ? "The server took too long to answer. Please try again."
        : "Can't reach the server. Check your internet connection and try again."
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  clearTimeout(timer);

  if (!response.ok) {
    throw new Error(readServerError(data) ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}
