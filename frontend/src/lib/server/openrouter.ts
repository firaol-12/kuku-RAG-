import "server-only";

/** Must match the vector(...) column size in db/schema.sql. */
export const EMBEDDING_DIMENSIONS = 1024;

const BASE_URL = (process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1").replace(/\/$/, "");
const EMBEDDING_MODEL = process.env.OPENROUTER_EMBEDDING_MODEL ?? "baai/bge-m3";
const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL ?? "google/gemini-3.8-flash";
const EMBED_BATCH = 64;
const MAX_ANSWER_TOKENS = 1500;

export class OpenRouterError extends Error {}

function headers() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new OpenRouterError("OPENROUTER_API_KEY is not set. Add it to .env.local.");
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    "X-Title": "Kuku",
  };
}

async function failure(res: Response, what: string) {
  let detail = "";
  try {
    const body = await res.json();
    detail = body?.error?.message ?? "";
  } catch {}
  return new OpenRouterError(`${what} failed (${res.status})${detail ? `: ${detail}` : ""}`);
}

export async function embed(texts: string[], signal?: AbortSignal): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH) {
    const res = await fetch(`${BASE_URL}/embeddings`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ model: EMBEDDING_MODEL, input: texts.slice(i, i + EMBED_BATCH) }),
      signal,
    });
    if (!res.ok) throw await failure(res, "Embedding request");
    const json: { data: { index: number; embedding: number[] }[] } = await res.json();
    const batch = [...json.data].sort((a, b) => a.index - b.index).map((d) => d.embedding);
    if (batch.length !== Math.min(EMBED_BATCH, texts.length - i)) throw new OpenRouterError("Embedding count mismatch");
    if (batch.some((v) => v.length !== EMBEDDING_DIMENSIONS)) {
      throw new OpenRouterError(
        `${EMBEDDING_MODEL} returned ${batch[0].length}-dimension vectors; the database expects ${EMBEDDING_DIMENSIONS}.`,
      );
    }
    out.push(...batch);
  }
  return out;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Streams the model's answer as text deltas. */
export async function* streamChat(messages: ChatMessage[], signal?: AbortSignal): AsyncGenerator<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: headers(),
    // Without max_tokens OpenRouter reserves credit for the model's full output limit (e.g. 65k tokens).
    body: JSON.stringify({ model: CHAT_MODEL, messages, stream: true, temperature: 0.2, max_tokens: MAX_ANSWER_TOKENS }),
    signal,
  });
  if (!res.ok || !res.body) throw await failure(res, "Chat request");

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let nl: number;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      // Lines starting with ":" are keep-alive comments
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      const json = JSON.parse(data);
      if (json.error) throw new OpenRouterError(json.error.message ?? "The model returned an error");
      const delta: string | undefined = json.choices?.[0]?.delta?.content;
      if (delta) yield delta;
    }
  }
}
