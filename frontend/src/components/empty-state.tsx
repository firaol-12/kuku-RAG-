"use client";

import { ArrowRightLeft, FileSearch, FileText, Languages, ListChecks } from "lucide-react";
import { useRef } from "react";
import { LANGUAGES, LANGUAGE_ORDER, SUGGESTION_PROMPTS, type SuggestionKind } from "@/lib/i18n";
import { useKutkut } from "@/lib/store";
import { Composer, type ComposerHandle } from "./composer";

const SUGGESTIONS: { kind: SuggestionKind; title: string; text: string; icon: typeof FileText }[] = [
  { kind: "summarize", title: "Summarize", text: "Get the key points of a long document.", icon: ListChecks },
  { kind: "find", title: "Find answers", text: "Ask a question and see the exact source page.", icon: FileSearch },
  { kind: "translate", title: "Translate", text: "Ask in one language, read in another.", icon: Languages },
  { kind: "compare", title: "Compare", text: "Check two documents side by side.", icon: ArrowRightLeft },
];

export function EmptyState() {
  const { state } = useKutkut();
  const composer = useRef<ComposerHandle>(null);
  const lang = LANGUAGES[state.language];

  return (
    <div className="relative mx-auto flex min-h-full w-full max-w-[720px] flex-col items-center justify-center px-4 py-10 sm:px-6">
      <div className="relative mb-6 animate-fade-up">
        <div aria-hidden className="absolute inset-0 -m-6 rounded-full bg-brand-500/40 blur-2xl dark:bg-brand-500/50" />
        <div className="relative grid size-14 place-items-center rounded-full bg-brand-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_10px_30px_-6px_rgb(69_88_255/0.8)]">
          <FileText className="size-6" strokeWidth={1.75} />
        </div>
      </div>

      <p
        key={state.language}
        lang={state.language}
        className="mb-5 animate-fade-up rounded-lg border border-line-strong bg-surface/70 px-3 py-1.5 text-xs text-fg/80 backdrop-blur dark:bg-white/[0.04]"
      >
        {lang.greeting}
      </p>

      <h1 className="mb-3 animate-fade-up text-balance text-center text-4xl font-bold tracking-tight [animation-delay:60ms] sm:text-5xl">
        Ask your documents{" "}
        <span className="bg-gradient-to-r from-brand-500 to-brand-300 bg-clip-text text-transparent dark:from-brand-400 dark:to-brand-200">
          anything
        </span>
      </h1>
      <p className="mb-8 animate-fade-up text-center text-sm text-muted [animation-delay:100ms]">
        Answers come only from your files, with the source passages shown.
        <span className="mt-2 flex flex-wrap justify-center gap-1.5">
          {LANGUAGE_ORDER.map((code) => (
            <span
              key={code}
              className="rounded-full border border-line px-2 py-0.5 text-[11px] text-subtle"
              lang={code}
            >
              {LANGUAGES[code].nativeLabel}
            </span>
          ))}
        </span>
      </p>

      {/* z-20: the animation creates a stacking context, keep composer popovers above the cards */}
      <div className="relative z-20 w-full animate-fade-up [animation-delay:140ms]">
        <Composer ref={composer} />
      </div>

      <div className="mt-8 grid w-full animate-fade-up grid-cols-2 gap-3 [animation-delay:200ms] md:grid-cols-4">
        {SUGGESTIONS.map(({ kind, title, text, icon: Icon }) => (
          <button
            key={kind}
            type="button"
            onClick={() => composer.current?.setText(SUGGESTION_PROMPTS[kind][state.language])}
            className="group relative flex flex-col items-start justify-start overflow-hidden rounded-2xl border border-line bg-surface/70 p-3.5 text-left transition hover:-translate-y-0.5 hover:border-brand-500/40 hover:shadow-[0_12px_30px_-12px_rgb(69_88_255/0.45)] dark:bg-white/[0.025]"
          >
            <span
              aria-hidden
              className="absolute -right-8 -top-8 size-20 rounded-full bg-brand-500/0 blur-2xl transition group-hover:bg-brand-500/30"
            />
            <Icon className="mb-3 size-4 text-brand-500 dark:text-brand-400" strokeWidth={2} />
            <span className="block text-sm font-semibold">{title}</span>
            <span className="mt-1 block text-xs leading-relaxed text-muted">{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
