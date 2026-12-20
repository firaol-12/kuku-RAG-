import "server-only";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import { fileExtension } from "@/lib/utils";

export interface Section {
  /** 1-based page number. Only PDFs have pages; other formats use null. */
  page: number | null;
  text: string;
}

export interface Extracted {
  pages: number | null;
  sections: Section[];
}

function clean(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractDocument(name: string, bytes: Uint8Array): Promise<Extracted> {
  const ext = fileExtension(name);

  if (ext === "pdf") {
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") throw new Error("This file is not a valid PDF.");
    const { totalPages, text } = await extractText(bytes, { mergePages: false });
    return {
      pages: totalPages,
      sections: text.map((t, i) => ({ page: i + 1, text: clean(t) })).filter((s) => s.text),
    };
  }

  if (ext === "docx") {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return { pages: null, sections: [{ page: null, text: clean(value) }].filter((s) => s.text) };
  }

  if (ext === "txt" || ext === "md") {
    const text = new TextDecoder("utf-8").decode(bytes);
    return { pages: null, sections: [{ page: null, text: clean(text) }].filter((s) => s.text) };
  }

  throw new Error(`Unsupported file type: .${ext}`);
}
