import { LANGUAGES } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/types";
import { isUuid, jsonError } from "@/lib/server/http";
import { embed, OpenRouterError, streamChat } from "@/lib/server/openrouter";
import { buildMessages, searchChunks } from "@/lib/server/rag";

export const maxDuration = 120;

const MAX_QUESTION_CHARS = 2000;
const MAX_DOCUMENTS = 50;

/**
 * Server-Sent Events, one JSON object per `data:` line:
 *   { type: "sources", sources }  → { type: "text", delta } …  → { type: "done" }
 *   { type: "error", message } may arrive at any point and ends the stream.
 */
export async function POST(request: Request) {
  let body: { question?: unknown; language?: unknown; documentIds?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected a JSON body.");
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  const language = body.language as LanguageCode;
  const documentIds = body.documentIds;
  if (!question || question.length > MAX_QUESTION_CHARS) {
    return jsonError(400, `Question must be 1–${MAX_QUESTION_CHARS} characters.`);
  }
  if (typeof language !== "string" || !Object.hasOwn(LANGUAGES, language)) return jsonError(400, "Unknown language.");
  if (!Array.isArray(documentIds) || documentIds.length === 0 || documentIds.length > MAX_DOCUMENTS) {
    return jsonError(400, "Select at least one document.");
  }
  if (!documentIds.every(isUuid)) return jsonError(400, "Invalid document id.");

  const signal = request.signal;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: object) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      try {
        const [queryVector] = await embed([question], signal);
        const sources = await searchChunks(queryVector, documentIds);
        if (sources.length === 0) {
          send({ type: "error", message: "No indexed passages found in the selected documents." });
          return;
        }
        send({ type: "sources", sources });
        for await (const delta of streamChat(buildMessages(question, language, sources), signal)) {
          send({ type: "text", delta });
        }
        send({ type: "done" });
      } catch (err) {
        if (signal.aborted) return; // the user pressed Stop
        console.error("[kuku] POST /api/ask:", err);
        send({
          type: "error",
          message: err instanceof OpenRouterError ? err.message : "Something went wrong while answering.",
        });
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
