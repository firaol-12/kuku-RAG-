"use client";

import { Fragment, type ReactNode } from "react";
import type { SourcePassage } from "@/lib/types";

/**
 * Renders a small, safe subset of markdown produced by the RAG backend:
 * paragraphs, "- " bullet lists, **bold**, and [n] citation markers.
 * No HTML is ever injected.
 */
export function AnswerText({
  text,
  sources,
  onCite,
  streaming,
}: {
  text: string;
  sources?: SourcePassage[];
  onCite: (sourceId: string) => void;
  streaming?: boolean;
}) {
  const blocks = text.split(/\n{2,}/);

  const inline = (line: string, key: string): ReactNode[] =>
    line.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((part, i) => {
      const k = `${key}-${i}`;
      const bold = part.match(/^\*\*([^*]+)\*\*$/);
      if (bold) return <strong key={k} className="font-semibold text-fg">{bold[1]}</strong>;
      const cite = part.match(/^\[(\d+)\]$/);
      if (cite) {
        const source = sources?.[Number(cite[1]) - 1];
        if (!source) return null;
        return (
          <button
            key={k}
            type="button"
            onClick={() => onCite(source.id)}
            title={source.page ? `${source.documentName}, page ${source.page}` : source.documentName}
            className="mx-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-md leading-none bg-brand-500/15 px-1 align-middle text-[10px] font-bold text-brand-700 transition hover:bg-brand-500 hover:text-white dark:text-brand-200"
          >
            {cite[1]}
          </button>
        );
      }
      return <Fragment key={k}>{part}</Fragment>;
    });

  return (
    <div className="space-y-3 text-[15px] leading-7 text-fg/90">
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        const isLast = bi === blocks.length - 1;
        const caret = streaming && isLast && (
          <span aria-hidden className="ml-0.5 inline-block h-4 w-[3px] translate-y-0.5 animate-blink rounded-full bg-brand-500" />
        );
        if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
          return (
            <ul key={bi} className="space-y-1.5 pl-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2.5">
                  <span aria-hidden className="mt-[11px] size-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span>
                    {inline(l.replace(/^\s*[-*]\s+/, ""), `${bi}-${li}`)}
                    {li === lines.length - 1 && caret}
                  </span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bi}>
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, `${bi}-${li}`)}
              </Fragment>
            ))}
            {caret}
          </p>
        );
      })}
    </div>
  );
}
