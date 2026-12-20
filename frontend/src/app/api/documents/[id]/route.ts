import { connection, type NextRequest } from "next/server";
import { deleteDocument, getDocument } from "@/lib/server/documents";
import { isUuid, jsonError, serverError } from "@/lib/server/http";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/documents/[id]">) {
  await connection();
  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError(404, "Document not found.");
  try {
    const doc = await getDocument(id);
    return doc ? Response.json(doc) : jsonError(404, "Document not found.");
  } catch (err) {
    return serverError(err, "GET /api/documents/[id]");
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/documents/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError(404, "Document not found.");
  try {
    return (await deleteDocument(id)) ? new Response(null, { status: 204 }) : jsonError(404, "Document not found.");
  } catch (err) {
    return serverError(err, "DELETE /api/documents/[id]");
  }
}
