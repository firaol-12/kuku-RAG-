/**
 * Frontend data layer.
 *
 * When NEXT_PUBLIC_API_URL is unset, every call is served by an in-browser mock so the
 * UI is fully usable without a backend. Set NEXT_PUBLIC_API_URL=/api to use the built-in
 * backend in src/app/api (see README):
 *
 *   GET    {API}/documents          -> DocumentFile[]
 *   POST   {API}/documents          multipart "file" -> DocumentFile (status "processing")
 *   GET    {API}/documents/:id      -> DocumentFile (poll until "ready" or "error")
 *   DELETE {API}/documents/:id      -> 204
 *   POST   {API}/ask                JSON AskRequest -> text/event-stream of AskEvent
 */
import { SAMPLE_ANSWERS, SAMPLE_PASSAGES } from "./mock-data";
import type { DocumentFile, LanguageCode, SourcePassage } from "./types";
import { uid } from "./utils";

export { ACCEPTED_TYPES, MAX_FILE_BYTES, validateFile } from "./files";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
export const USING_MOCK = !API_URL;

const POLL_MS = 1500;
const INDEXING_TIMEOUT_MS = 15 * 60 * 1000;

export interface AskRequest {
  question: string;
  language: LanguageCode;
  documentIds: string[];
}

export interface AskCallbacks {
  /** Called with the full answer text so far. */
  onText: (text: string) => void;
  onSources: (sources: SourcePassage[]) => void;
  signal: AbortSignal;
}

type AskEvent =
  | { type: "sources"; sources: SourcePassage[] }
  | { type: "text"; delta: string }
  | { type: "done" }
  | { type: "error"; message: string };

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

async function errorFrom(res: Response, fallback: string) {
  try {
    const body = await res.json();
    if (typeof body?.error === "string") return new Error(body.error);
  } catch {}
  return new Error(`${fallback} (${res.status})`);
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export async function listDocuments(): Promise<DocumentFile[]> {
  if (!API_URL) return [];
  const res = await fetch(`${API_URL}/documents`, { cache: "no-store" });
  if (!res.ok) throw await errorFrom(res, "Could not load documents");
  return res.json();
}

export async function deleteDocument(id: string): Promise<void> {
  if (!API_URL) return;
  const res = await fetch(`${API_URL}/documents/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw await errorFrom(res, "Could not remove document");
}

export async function uploadDocument(
  file: File,
  onProgress: (pct: number) => void,
): Promise<Pick<DocumentFile, "id" | "pages">> {
  if (API_URL) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const body = new FormData();
      body.append("file", file);
      xhr.open("POST", `${API_URL}/documents`);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        let json: { id?: string; pages?: number; error?: string } = {};
        try {
          json = JSON.parse(xhr.responseText);
        } catch {}
        if (xhr.status >= 200 && xhr.status < 300 && json.id) resolve({ id: json.id, pages: json.pages });
        else reject(new Error(json.error ?? `Upload failed (${xhr.status})`));
      };
      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.send(body);
    });
  }

  for (let pct = 0; pct <= 100; pct += 8 + Math.random() * 14) {
    onProgress(Math.min(100, Math.round(pct)));
    await sleep(120);
  }
  onProgress(100);
  return { id: uid(), pages: Math.max(1, Math.round(file.size / 60_000)) };
}

/** Waits for server-side chunking + embedding to finish. Throws with the server's error message. */
export async function waitForIndexing(id: string): Promise<Pick<DocumentFile, "pages">> {
  if (!API_URL) {
    await sleep(1400);
    return {};
  }
  const deadline = Date.now() + INDEXING_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const res = await fetch(`${API_URL}/documents/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (res.status === 404) throw new Error("Document was removed");
    if (res.ok) {
      const doc: DocumentFile = await res.json();
      if (doc.status === "ready") return { pages: doc.pages };
      if (doc.status === "error") throw new Error(doc.error ?? "Indexing failed");
    }
    await sleep(POLL_MS);
  }
  throw new Error("Indexing is taking too long");
}

// ---------------------------------------------------------------------------
// Ask
// ---------------------------------------------------------------------------

export async function ask(req: AskRequest, cb: AskCallbacks): Promise<void> {
  if (API_URL) {
    const res = await fetch(`${API_URL}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal: cb.signal,
    });
    if (!res.ok || !res.body) throw await errorFrom(res, "Request failed");

    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let text = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let end: number;
      while ((end = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const data = frame
          .split("\n")
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trim())
          .join("");
        if (!data) continue;
        const event: AskEvent = JSON.parse(data);
        if (event.type === "sources") cb.onSources(event.sources);
        else if (event.type === "text") cb.onText((text += event.delta));
        else if (event.type === "error") throw new Error(event.message);
        else if (event.type === "done") return;
      }
    }
    if (!text) throw new Error("The answer stream ended unexpectedly");
    return;
  }

  // Mock: "retrieve" passages from the selected docs, then stream an answer word by word.
  await sleep(900, cb.signal);

  const pool = req.documentIds.flatMap((id) => SAMPLE_PASSAGES[id] ?? []);
  const fallback = Object.values(SAMPLE_PASSAGES).flat();
  const picked = (pool.length ? pool : fallback).slice(0, 3);
  const sources: SourcePassage[] = picked.map((p, i) => ({ ...p, id: uid(), score: 0.92 - i * 0.07 }));
  cb.onSources(sources);

  const answer = SAMPLE_ANSWERS[req.language];
  const tokens = answer.split(/(\s+)/);
  let text = "";
  for (const token of tokens) {
    text += token;
    cb.onText(text);
    if (token.trim()) await sleep(18 + Math.random() * 30, cb.signal);
  }
}
