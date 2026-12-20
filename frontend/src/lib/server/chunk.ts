import "server-only";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import type { Section } from "./extract";

export const CHUNK_SIZE = 1000;
export const CHUNK_OVERLAP = 150;

/**
 * Tried in order: paragraphs, lines, then sentence ends, then clause marks, then words.
 * Includes Ethiopic punctuation so Amharic and Tigrinya text splits at real sentence
 * boundaries: ። (full stop), ፧ (question mark), ፤ (semicolon), ፣ (comma), ፦ (colon).
 */
const SEPARATORS = ["\n\n", "\n", "።", "፧", "? ", "! ", ". ", "፤", "; ", "፦", "፣", ", ", " ", ""];

// Character-based length on purpose: token counters split Ethiopic script very unevenly.
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: CHUNK_SIZE,
  chunkOverlap: CHUNK_OVERLAP,
  separators: SEPARATORS,
  keepSeparator: true,
});

// keepSeparator puts the separator at the *start* of the next chunk ("። next sentence").
const LEADING_PUNCT = /^[\s።፧?!.፤;፦፣,]+/;

export interface Chunk {
  page: number | null;
  content: string;
}

export async function chunkSections(sections: Section[]): Promise<Chunk[]> {
  const chunks: Chunk[] = [];
  for (const section of sections) {
    const pieces = await splitter.splitText(section.text);
    let prev: Chunk | null = null;
    for (const piece of pieces) {
      let content = piece;
      const lead = content.match(LEADING_PUNCT);
      if (lead) {
        content = content.slice(lead[0].length);
        // Give the sentence-ending mark back to the chunk it belongs to.
        const mark = lead[0].trim();
        if (prev && mark && !prev.content.endsWith(mark)) prev.content += mark;
      }
      content = content.trim();
      if (content.length < 3) continue;
      prev = { page: section.page, content };
      chunks.push(prev);
    }
  }
  return chunks;
}
