"use client";

import { AlertCircle, Check, Copy, FileText, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { LANGUAGES } from "@/lib/i18n";
import { useKuku } from "@/lib/store";
import type { Message } from "@/lib/types";
import { cn, truncate } from "@/lib/utils";
import { AnswerText } from "./answer-text";
import { Logo } from "./ui";

export function MessageList({ messages }: { messages: Message[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);

  // Keep the newest content in view while the answer streams in
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, last?.content.length]);

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-8 px-4 pb-6 pt-8 sm:px-6">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <UserMessage key={m.id} message={m} />
        ) : (
          <AssistantMessage key={m.id} message={m} question={messages[i - 1]?.content} />
        ),
      )}
      <div ref={bottomRef} />
    </div>
  );
}

function UserMessage({ message }: { message: Message }) {
  return (
    <div className="flex animate-fade-up justify-end">
      <div className="max-w-[85%]">
        <div
          lang={message.language}
          className="rounded-2xl rounded-br-md bg-brand-500 px-4 py-2.5 text-[15px] leading-relaxed text-white shadow-[0_8px_24px_-10px_rgb(69_88_255/0.8)]"
        >
          {message.content}
        </div>
        <p className="mt-1.5 text-right text-[11px] text-subtle">{LANGUAGES[message.language].nativeLabel}</p>
      </div>
    </div>
  );
}

function AssistantMessage({ message, question }: { message: Message; question?: string }) {
  const { state, dispatch, sendQuestion } = useKuku();
  const [copied, setCopied] = useState(false);
  const sources = message.sources ?? [];
  const isOpen = state.openSources?.messageId === message.id;
  const openSource = (sourceId?: string) => dispatch({ type: "sources/open", messageId: message.id, sourceId });

  // While the question is processed, show only the animated chicken; it's replaced by the answer.
  if (message.status === "thinking") {
    return (
      <div role="status" aria-label="Kuku is thinking" className="animate-fade-in">
        <Image
          src="/brand/chicken-thinking.webp"
          alt=""
          width={36}
          height={36}
          unoptimized
          priority
          // Cropped tight to the chicken; 36px sits just above the 28px logo
          className="pointer-events-none size-9 select-none drop-shadow-[0_4px_8px_rgb(69_88_255/0.3)]"
        />
      </div>
    );
  }

  return (
    <div className="flex animate-fade-up gap-3.5">
      <Logo className="mt-0.5 size-7" />
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 font-brand text-[15px] font-semibold">kuku</p>

        {message.content && (
          <div lang={message.language}>
            <AnswerText
              text={message.content}
              sources={sources}
              onCite={openSource}
              streaming={message.status === "streaming"}
            />
          </div>
        )}

        {message.status === "stopped" && <p className="mt-2 text-xs italic text-subtle">Stopped.</p>}

        {message.status === "error" && (
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">
            <AlertCircle className="size-4 shrink-0" />
            {message.error}
            {question && (
              <button
                type="button"
                onClick={() => sendQuestion(question)}
                className="ml-auto inline-flex items-center gap-1 font-medium hover:underline"
              >
                <RotateCcw className="size-3.5" /> Retry
              </button>
            )}
          </div>
        )}

        {sources.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">
                Sources · {sources.length} passages
              </p>
              <button
                type="button"
                onClick={() => (isOpen ? dispatch({ type: "sources/close" }) : openSource())}
                className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-300"
              >
                {isOpen ? "Hide passages" : "Show passages"}
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {sources.map((s, i) => {
                const active = isOpen && state.openSources?.sourceId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => openSource(s.id)}
                    className={cn(
                      "group rounded-xl border p-3 text-left transition",
                      active
                        ? "border-brand-500/60 bg-brand-500/10"
                        : "border-line bg-surface/60 hover:border-brand-500/40 dark:bg-white/[0.025]",
                    )}
                  >
                    <span className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted">
                      <span className="grid size-4 place-items-center rounded bg-brand-500 text-[9px] font-bold text-white">
                        {i + 1}
                      </span>
                      <FileText className="size-3 shrink-0" />
                      <span className="truncate">{s.documentName}</span>
                      {s.page && <span className="ml-auto shrink-0 font-medium text-fg/70">p. {s.page}</span>}
                    </span>
                    <span className="line-clamp-2 text-xs leading-relaxed text-fg/75">{truncate(s.text, 110)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {message.status === "done" && message.content && (
          <div className="mt-3 flex items-center gap-1">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(message.content.replace(/\s?\[\d+\]/g, ""));
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs text-subtle transition hover:bg-surface-2 hover:text-fg dark:hover:bg-white/5"
            >
              {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            {question && (
              <button
                type="button"
                onClick={() => sendQuestion(question)}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs text-subtle transition hover:bg-surface-2 hover:text-fg dark:hover:bg-white/5"
              >
                <RotateCcw className="size-3.5" />
                Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
