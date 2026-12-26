"use client";

import { FileText, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useKuku } from "@/lib/store";
import type { SourcePassage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { IconButton } from "./ui";

function Highlighted({ passage }: { passage: SourcePassage }) {
  const { text, highlight } = passage;
  const at = highlight ? text.indexOf(highlight) : -1;
  if (!highlight || at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-brand-500/20 px-0.5 text-fg dark:bg-brand-400/25">{highlight}</mark>
      {text.slice(at + highlight.length)}
    </>
  );
}

export function SourcesPanel() {
  const { state, dispatch, activeChat } = useKuku();
  const open = state.openSources;
  const message = activeChat?.messages.find((m) => m.id === open?.messageId);
  const sources = message?.sources ?? [];
  const refs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (open?.sourceId) refs.current[open.sourceId]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [open?.sourceId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dispatch({ type: "sources/close" });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dispatch]);

  if (!open || !message) return null;

  return (
    <>
      {/* Backdrop on smaller screens where the panel overlays the chat */}
      <button
        type="button"
        aria-label="Close sources"
        onClick={() => dispatch({ type: "sources/close" })}
        className="fixed inset-0 z-30 animate-fade-in bg-black/40 backdrop-blur-sm xl:hidden"
      />
      <aside
        aria-label="Source passages"
        className={cn(
          "z-40 flex w-[min(380px,90vw)] shrink-0 animate-slide-in-right flex-col border-l border-line bg-surface dark:bg-[#080a14]",
          "fixed inset-y-0 right-0 xl:static xl:bg-transparent xl:dark:bg-transparent",
        )}
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold">Source passages</h2>
            <p className="text-xs text-muted">Retrieved from your documents for this answer</p>
          </div>
          <IconButton label="Close sources" className="ml-auto" onClick={() => dispatch({ type: "sources/close" })}>
            <X className="size-4" />
          </IconButton>
        </header>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {sources.map((s, i) => {
            const active = open.sourceId === s.id;
            return (
              <article
                key={s.id}
                ref={(el) => {
                  refs.current[s.id] = el;
                }}
                className={cn(
                  "rounded-2xl border p-4 transition",
                  active
                    ? "border-brand-500/60 bg-brand-500/[0.07] shadow-[0_0_0_4px_rgb(69_88_255/0.08)]"
                    : "border-line bg-surface-2/50 dark:bg-white/[0.02]",
                )}
              >
                <header className="mb-3 flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-lg bg-brand-500 text-[11px] font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 truncate text-xs font-medium">
                      <FileText className="size-3.5 shrink-0 text-subtle" />
                      <span className="truncate">{s.documentName}</span>
                    </span>
                    {s.page && <span className="text-[11px] text-subtle">Page {s.page}</span>}
                  </span>
                  <span
                    className="ml-auto shrink-0 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
                    title="Retrieval similarity"
                  >
                    {Math.round(s.score * 100)}% match
                  </span>
                </header>
                <blockquote className="border-l-2 border-brand-500/50 pl-3 text-[13px] leading-6 text-fg/80">
                  <Highlighted passage={s} />
                </blockquote>
              </article>
            );
          })}
        </div>
      </aside>
    </>
  );
}
