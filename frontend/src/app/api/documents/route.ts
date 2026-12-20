import { after, connection } from "next/server";
import { MAX_FILE_BYTES, validateFile } from "@/lib/files";
import { createDocument, indexDocument, listDocuments } from "@/lib/server/documents";
import { jsonError, serverError } from "@/lib/server/http";

// Indexing continues in after() once the response is sent; give it time to embed large files.
export const maxDuration = 300;

export async function GET() {
  await connection();
  try {
    return Response.json(await listDocuments());
  } catch (err) {
    return serverError(err, "GET /api/documents");
  }
}

export async function POST(request: Request) {
  // Reject oversized bodies before reading them (allow some room for multipart framing).
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_FILE_BYTES + 64 * 1024) return jsonError(413, "File is larger than 25 MB.");

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return jsonError(400, "Expected a multipart form with a 'file' field.");
  }
  if (!(file instanceof File)) return jsonError(400, "Expected a multipart form with a 'file' field.");

  const name = file.name.replace(/[\u0000-\u001f\\/]/g, "_").slice(0, 255);
  const problem = validateFile({ name, size: file.size });
  if (problem) return jsonError(400, problem);

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const doc = await createDocument(name, file.size);
    after(() => indexDocument(doc.id, name, bytes));
    return Response.json(doc, { status: 201 });
  } catch (err) {
    return serverError(err, "POST /api/documents");
  }
}
