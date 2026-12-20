import "server-only";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export function jsonError(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Logs the real error and returns a generic 500 so internals don't leak to the browser. */
export function serverError(err: unknown, where: string) {
  console.error(`[kuku] ${where}:`, err);
  return jsonError(500, "Something went wrong on the server.");
}
