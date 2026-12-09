"use client";

import { ArrowRight, Check, ChevronDown, Globe, Library, Paperclip, Square } from "lucide-react";
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { ACCEPTED_TYPES } from "@/lib/api";
import { LANGUAGES, LANGUAGE_ORDER } from "@/lib/i18n";
import { useDocAsk } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Popover } from "./popover";
import { Chip } from "./ui";

export interface ComposerHandle {
  setText: (text: string) => void;
  focus: () => void;
}

export const Composer = forwardRef<ComposerHandle, { compact?: boolean }>(function Composer({ compact }, ref) {
  const { state, dispatch, sendQuestion, stop, isAnswering, uploadFiles, questionsLeft } = useDocAsk();
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lang = LANGUAGES[state.language];
  const readyDocs = state.documents.filter((d) => d.status === "ready");
  const scopeCount = state.scope.filter((id) => readyDocs.some((d) => d.id === id)).length;
  const canSend = text.trim().length > 0 && !isAnswering && questionsLeft > 0;

  useImperativeHandle(ref, () => ({
    setText: (t) => {
      setText(t);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    focus: () => textareaRef.current?.focus(),
  }));

  // Auto-grow the textarea up to a max height
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  const submit = () => {
    if (!canSend) return;
    sendQuestion(text);
    setText("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={cn(
        "group/composer relative w-full rounded-2xl border border-line-strong bg-surface/90 backdrop-blur-xl transition",
        "shadow-[0_8px_40px_-12px_rgb(15_20_60/0.18)] dark:bg-white/[0.035] dark:shadow-[0_8px_40px_-12px_rgb(0_0_0/0.6)]",
        "focus-within:border-brand-500/50 focus-within:shadow-[0_0_0_4px_rgb(69_88_255/0.10),0_8px_40px_-12px_rgb(69_88_255/0.35)]",
      )}
    >
      <label htmlFor="question" className="sr-only">
        Your question
      </label>
      <textarea
        id="question"
        ref={textareaRef}
        value={text}
        rows={compact ? 1 : 2}
        lang={state.language}
        placeholder={lang.placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        className={cn(
          "block w-full resize-none bg-transparent px-4 text-[15px] leading-relaxed text-fg outline-none placeholder:text-subtle",
          compact ? "min-h-12 pt-3.5" : "min-h-16 pt-4",
        )}
      />

      <div className="flex items-center gap-2 border-t border-line px-2.5 py-2.5">
        <Popover
          side={compact ? "top" : "bottom"}
          trigger={({ open, toggle }) => (
            <Chip onClick={toggle} active={open} aria-haspopup="dialog" aria-expanded={open}>
              <Library className="size-3.5" />
              <span className="hidden sm:inline">Search</span>
              <span className="rounded-md bg-brand-500/15 px-1.5 text-[10px] font-semibold text-brand-700 dark:text-brand-200">
                {scopeCount}
              </span>
            </Chip>
          )}
        >
          {() => (
            <div className="w-64">
              <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                Search in documents
              </p>
              {readyDocs.map((d) => {
                const on = state.scope.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={on}
                    onClick={() => dispatch({ type: "scope/toggle", id: d.id })}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm hover:bg-surface-2 dark:hover:bg-white/5"
                  >
                    <span
                      className={cn(
                        "grid size-4 place-items-center rounded border",
                        on ? "border-brand-500 bg-brand-500 text-white" : "border-line-strong",
                      )}
                    >
                      {on && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <span className="truncate">{d.name}</span>
                  </button>
                );
              })}
              {readyDocs.length === 0 && <p className="px-2.5 py-2 text-sm text-muted">Upload a document first.</p>}
            </div>
          )}
        </Popover>

        <Popover
          side={compact ? "top" : "bottom"}
          trigger={({ open, toggle }) => (
            <Chip onClick={toggle} active={open} aria-haspopup="dialog" aria-expanded={open}>
              <Globe className="size-3.5" />
              {lang.nativeLabel}
              <ChevronDown className={cn("size-3 transition", open && "rotate-180")} />
            </Chip>
          )}
        >
          {(close) => (
            <div className="w-56">
              <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                Question &amp; answer language
              </p>
              {LANGUAGE_ORDER.map((code) => {
                const l = LANGUAGES[code];
                const on = code === state.language;
                return (
                  <button
                    key={code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={on}
                    onClick={() => {
                      dispatch({ type: "language/set", language: code });
                      close();
                      textareaRef.current?.focus();
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm hover:bg-surface-2 dark:hover:bg-white/5",
                      on && "text-brand-700 dark:text-brand-200",
                    )}
                  >
                    <span>
                      <span className="font-medium">{l.nativeLabel}</span>
                      {l.nativeLabel !== l.label && <span className="ml-2 text-xs text-subtle">{l.label}</span>}
                    </span>
                    {on && <Check className="size-4" />}
                  </button>
                );
              })}
            </div>
          )}
        </Popover>

        <Chip onClick={() => fileRef.current?.click()}>
          <Paperclip className="size-3.5" />
          <span className="hidden sm:inline">Attach file</span>
        </Chip>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <span className="ml-auto hidden text-[11px] text-subtle lg:inline">
          <kbd className="font-sans">Enter</kbd> to send · <kbd className="font-sans">Shift + Enter</kbd> new line
        </span>

        {isAnswering ? (
          <button
            type="button"
            onClick={stop}
            aria-label="Stop generating"
            title="Stop generating"
            className="ml-auto grid size-9 place-items-center rounded-xl bg-fg text-bg transition hover:opacity-90 lg:ml-2"
          >
            <Square className="size-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send question"
            title="Send"
            className={cn(
              "ml-auto grid size-9 place-items-center rounded-xl text-white transition lg:ml-2",
              "bg-brand-500 shadow-[0_4px_16px_-4px_rgb(69_88_255/0.8)] hover:bg-brand-600 active:scale-95",
              "disabled:cursor-not-allowed disabled:bg-brand-500/40 disabled:shadow-none",
            )}
          >
            <ArrowRight className="size-4" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </form>
  );
});
