/** Upload rules shared by the browser (early feedback) and the server (enforcement). */
export const ACCEPTED_TYPES = [".pdf", ".docx", ".txt", ".md"];
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function validateFile(file: { name: string; size: number }): string | null {
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  if (!ACCEPTED_TYPES.includes(ext)) return `${file.name}: unsupported file type. Use PDF, DOCX, TXT or MD.`;
  if (file.size > MAX_FILE_BYTES) return `${file.name}: file is larger than 25 MB.`;
  if (file.size === 0) return `${file.name}: file is empty.`;
  return null;
}
