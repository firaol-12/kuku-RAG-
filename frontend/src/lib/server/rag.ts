import "server-only";
import { LANGUAGES } from "@/lib/i18n";
import type { LanguageCode, SourcePassage } from "@/lib/types";
import { db, toVector } from "./db";
import type { ChatMessage } from "./openrouter";

export const TOP_K = 5;

interface ChunkMatch {
  id: string;
  document_id: string;
  document_name: string;
  page: number | null;
  content: string;
  score: number;
}

/** Nearest chunks by cosine similarity, limited to the given ready documents. */
export async function searchChunks(queryVector: number[], documentIds: string[], k = TOP_K): Promise<SourcePassage[]> {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    // With a WHERE filter the HNSW index could otherwise return fewer than k rows.
    await client.query("SET LOCAL hnsw.iterative_scan = strict_order");
    const { rows } = await client.query<ChunkMatch>(
      `SELECT c.id, c.document_id, d.name AS document_name, c.page, c.content,
              1 - (c.embedding <=> $1::vector) AS score
       FROM chunks c JOIN documents d ON d.id = c.document_id
       WHERE c.document_id = ANY($2::uuid[]) AND d.status = 'ready'
       ORDER BY c.embedding <=> $1::vector
       LIMIT $3`,
      [toVector(queryVector), documentIds, k],
    );
    await client.query("COMMIT");
    return rows.map((r) => ({
      id: r.id,
      documentId: r.document_id,
      documentName: r.document_name,
      page: r.page ?? undefined,
      text: r.content,
      score: Math.max(0, Math.min(1, Number(r.score))),
    }));
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export function buildMessages(question: string, language: LanguageCode, passages: SourcePassage[]): ChatMessage[] {
  const lang = LANGUAGES[language].label;
  const system = `You are Kuku, an assistant that answers questions about the user's documents.

Rules:
- Use only the numbered passages provided. Do not use outside knowledge.
- Write the whole answer in ${lang}, even if the passages are in another language.
- After each statement taken from a passage, cite it as [n] using the passage number, for example [1] or [2][3].
- If the passages do not contain the answer, say so briefly in ${lang}. Do not guess.
- Formatting: short paragraphs, "- " bullet lists and **bold** only. No headings, tables or links.`;

  const context = passages
    .map((p, i) => `[${i + 1}] ${p.documentName}${p.page ? `, page ${p.page}` : ""}\n${p.text}`)
    .join("\n\n");

  return [
    { role: "system", content: system },
    { role: "user", content: `Passages:\n\n${context}\n\nQuestion: ${question}` },
  ];
}
