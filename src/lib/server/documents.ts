import "server-only";
import type { DocumentFile } from "@/lib/types";
import { chunkSections } from "./chunk";
import { db, toVector } from "./db";
import { extractDocument } from "./extract";
import { embed } from "./openrouter";

/** Indexing runs in-process; if the server restarts mid-way the row would stay "processing" forever. */
const STALE_AFTER = "15 minutes";
const INSERT_BATCH = 100;

interface DocumentRow {
  id: string;
  name: string;
  size_bytes: string;
  pages: number | null;
  status: "processing" | "ready" | "error";
  error: string | null;
}

function toDocument(row: DocumentRow): DocumentFile {
  return {
    id: row.id,
    name: row.name,
    sizeBytes: Number(row.size_bytes),
    pages: row.pages ?? undefined,
    status: row.status,
    progress: 100,
    error: row.error ?? undefined,
  };
}

async function expireStale() {
  await db().query(
    `UPDATE documents SET status = 'error', error = 'Indexing was interrupted. Upload the file again.'
     WHERE status = 'processing' AND created_at < now() - $1::interval`,
    [STALE_AFTER],
  );
}

export async function listDocuments(): Promise<DocumentFile[]> {
  await expireStale();
  const { rows } = await db().query<DocumentRow>(
    "SELECT id, name, size_bytes, pages, status, error FROM documents ORDER BY created_at DESC",
  );
  return rows.map(toDocument);
}

export async function getDocument(id: string): Promise<DocumentFile | null> {
  await expireStale();
  const { rows } = await db().query<DocumentRow>(
    "SELECT id, name, size_bytes, pages, status, error FROM documents WHERE id = $1",
    [id],
  );
  return rows[0] ? toDocument(rows[0]) : null;
}

export async function createDocument(name: string, sizeBytes: number): Promise<DocumentFile> {
  const { rows } = await db().query<DocumentRow>(
    `INSERT INTO documents (name, size_bytes, status) VALUES ($1, $2, 'processing')
     RETURNING id, name, size_bytes, pages, status, error`,
    [name, sizeBytes],
  );
  return toDocument(rows[0]);
}

/** Returns false when no document had that id. Chunks are removed by ON DELETE CASCADE. */
export async function deleteDocument(id: string): Promise<boolean> {
  const { rowCount } = await db().query("DELETE FROM documents WHERE id = $1", [id]);
  return (rowCount ?? 0) > 0;
}

/** Extract → chunk → embed → store. Records the outcome on the document row. */
export async function indexDocument(id: string, name: string, bytes: Uint8Array): Promise<void> {
  try {
    const { pages, sections } = await extractDocument(name, bytes);
    const chunks = await chunkSections(sections);
    if (chunks.length === 0) {
      throw new Error("No text found. Scanned PDFs (images of text) are not supported yet.");
    }
    const vectors = await embed(chunks.map((c) => c.content));

    const client = await db().connect();
    try {
      await client.query("BEGIN");
      for (let i = 0; i < chunks.length; i += INSERT_BATCH) {
        const values: unknown[] = [];
        const tuples = chunks.slice(i, i + INSERT_BATCH).map((c, j) => {
          const n = values.length;
          values.push(id, i + j, c.page, c.content, toVector(vectors[i + j]));
          return `($${n + 1}, $${n + 2}, $${n + 3}, $${n + 4}, $${n + 5}::vector)`;
        });
        await client.query(
          `INSERT INTO chunks (document_id, chunk_index, page, content, embedding) VALUES ${tuples.join(", ")}`,
          values,
        );
      }
      // If the user deleted the document meanwhile, the inserts above fail on the foreign key and roll back.
      await client.query("UPDATE documents SET status = 'ready', pages = $2, error = NULL WHERE id = $1", [id, pages]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Indexing failed";
    console.error(`[kuku] indexing ${id} (${name}) failed:`, err);
    await db()
      .query("UPDATE documents SET status = 'error', error = $2 WHERE id = $1", [id, message.slice(0, 500)])
      .catch(() => {});
  }
}
