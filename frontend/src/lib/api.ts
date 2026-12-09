/**
 * Frontend data layer.
 *
 * When NEXT_PUBLIC_API_URL is unset, every call is served by an in-browser mock so the
 * UI is fully usable without a backend. Set NEXT_PUBLIC_API_URL to talk to a real RAG
 * service that implements the contract below:
 *
 *   POST {API}/documents            multipart "file"  -> { id, name, sizeBytes, pages }
 *   POST {API}/ask                  JSON AskRequest   -> { answer: string, sources: SourcePassage[] }
 */
import { SAMPLE_ANSWERS, SAMPLE_PASSAGES } from "./mock-data";
import type { DocumentFile, LanguageCode, SourcePassage } from "./types";
import { uid } from "./utils";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

export const ACCEPTED_TYPES = [".pdf", ".docx", ".txt", ".md"];
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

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

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

export function validateFile(file: File): string | null {
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  if (!ACCEPTED_TYPES.includes(ext)) return `${file.name}: unsupported file type. Use PDF, DOCX, TXT or MD.`;
  if (file.size > MAX_FILE_BYTES) return `${file.name}: file is larger than 25 MB.`;
  return null;
}

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------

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
        if (xhr.status >= 200 && xhr.status < 300) {
          const json = JSON.parse(xhr.responseText);
          resolve({ id: json.id, pages: json.pages });
        } else reject(new Error(`Upload failed (${xhr.status})`));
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

/** Simulates server-side chunking + embedding after the upload finishes. */
export async function waitForIndexing(): Promise<void> {
  if (API_URL) return; // a real backend would expose a status endpoint; poll it here
  await sleep(1400);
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
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    const json: { answer: string; sources: SourcePassage[] } = await res.json();
    cb.onSources(json.sources);
    cb.onText(json.answer);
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
