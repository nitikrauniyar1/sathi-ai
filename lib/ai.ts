import type { ErrorCode } from "./types";

export type ChatTurn = { role: "system" | "user" | "assistant"; content: string };

type Target = { url: string; key: string; model: string; extra: Record<string, unknown> };

/** Models are tried in this order. If one is busy or fails, the next one is used. */
function targets(): Target[] {
  const list: Target[] = [];
  const groq = process.env.GROQ_API_KEY?.trim();
  const gemini = process.env.GEMINI_API_KEY?.trim();

  if (groq) {
    const url = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
    const models = [
      process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      process.env.GROQ_BACKUP_MODEL || "openai/gpt-oss-20b",
    ];
    for (const model of new Set(models)) {
      const extra: Record<string, unknown> = { max_completion_tokens: 2048 };
      // Low reasoning = faster replies and fewer tokens used.
      if (model.startsWith("openai/gpt-oss")) {
        extra.reasoning_effort = "low";
        extra.include_reasoning = false;
      }
      list.push({ url, key: groq, model, extra });
    }
  }

  if (gemini) {
    list.push({
      url: process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai",
      key: gemini,
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      extra: {},
    });
    const backupModel = process.env.GEMINI_BACKUP_MODEL || "gemini-3.5-flash-lite";
    if (backupModel !== (process.env.GEMINI_MODEL || "gemini-3.8-flash")) {
      list.push({
        url: process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai",
        key: gemini,
        model: backupModel,
        extra: {},
      });
    }
  }

  return list;
}

export class AIError extends Error {
  constructor(public code: ErrorCode) {
    super(code);
  }
}

/** Returns the streaming response of the first model that accepts the request. */
export async function openStream(messages: ChatTurn[], signal: AbortSignal) {
  const list = targets();
  if (list.length === 0) throw new AIError("no-key");

  let code: ErrorCode = "failed";

  for (const t of list) {
    try {
      // The timeout only covers waiting for the reply to start.
      const startTimer = new AbortController();
      const timer = setTimeout(() => startTimer.abort(), 20_000);
      const res = await fetch(`${t.url}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${t.key}` },
        body: JSON.stringify({ model: t.model, messages, stream: true, ...t.extra }),
        signal: AbortSignal.any([signal, startTimer.signal]),
      }).finally(() => clearTimeout(timer));

      if (res.ok && res.body) return res.body;

      console.error(`[ai] ${t.model} returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
      if (res.status === 429 || res.status === 413) code = "rate-limit";
      else if (res.status === 503 || res.status === 502) code = "unavailable";
      else if (res.status === 401 || res.status === 403) code = "bad-key";
    } catch (err) {
      if (signal.aborted) throw err;
      console.error(`[ai] ${t.model} request failed:`, err);
    }
  }

  throw new AIError(code);
}

/** Turns the provider's server-sent events into plain text pieces. */
export async function* readText(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = done ? "" : lines.pop()!;

    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      const json = JSON.parse(data);
      if (json.error) throw new AIError("failed");
      const text: string | undefined = json.choices?.[0]?.delta?.content;
      if (text) yield text;
    }

    if (done) break;
  }
}
