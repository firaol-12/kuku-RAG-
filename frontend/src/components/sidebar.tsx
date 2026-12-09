"use client";

import { MessageSquare, Plus, Trash2, Upload } from "lucide-react";
import { useRef } from "react";
import { ACCEPTED_TYPES } from "@/lib/api";
import { useDocAsk } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DocumentRow } from "./document-row";
import { SectionLabel } from "./ui";

export function Sidebar({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  const { state, dispatch, uploadFiles, questionsLeft, dailyLimit } = useDocAsk();
  const inputRef = useRef<HTMLInputElement>(null);
  const view = state.sidebarView;
  const docs = view === "documents" ? state.documents : state.documents.slice(0, 6);
  const chats = view === "history" ? state.chats : state.chats.slice(0, 8);

  const uploadButton = (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className="grid size-6 place-items-center rounded-md text-subtle transition hover:bg-surface-2 hover:text-fg dark:hover:bg-white/5"
      aria-label="Upload document"
      title="Upload document"
    >
      <Upload className="size-3.5" />
    </button>
  );

  return (
    <aside className={cn("flex w-[260px] shrink-0 flex-col border-r border-line", className)}>
      <div className="p-3 pb-0">
        <button
          type="button"
          onClick={() => {
            dispatch({ type: "chat/new" });
            onNavigate?.();
          }}
          className="group flex h-10 w-full items-center gap-2 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium shadow-sm transition hover:border-brand-500/50 hover:shadow-[0_0_0_4px_rgb(69_88_255/0.08)] dark:bg-white/[0.03]"
        >
          <Plus className="size-4 text-brand-500 transition group-hover:rotate-90" />
          New chat
          <kbd className="ml-auto hidden rounded border border-line px-1.5 py-0.5 font-sans text-[10px] text-subtle lg:inline">
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {view !== "history" && (
          <section aria-label="Documents">
            <SectionLabel action={uploadButton}>Documents</SectionLabel>
            {view === "documents" && (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mb-2 flex w-full flex-col items-center gap-1 rounded-xl border border-dashed border-line-strong px-3 py-5 text-center text-xs text-muted transition hover:border-brand-500/60 hover:bg-brand-500/5"
              >
                <Upload className="mb-1 size-5 text-brand-500" />
                <span className="font-medium text-fg">Upload a document</span>
                PDF, DOCX, TXT or MD · up to 25 MB
              </button>
            )}
            <div className="space-y-0.5">
              {docs.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} detailed={view === "documents"} />
              ))}
              {docs.length === 0 && <p className="px-2 py-2 text-xs text-subtle">No documents yet.</p>}
            </div>
            {view !== "documents" && state.documents.length > docs.length && (
              <button
                type="button"
                onClick={() => dispatch({ type: "sidebar/view", view: "documents" })}
                className="px-2 py-1.5 text-xs font-medium text-brand-600 hover:underline dark:text-brand-300"
              >
                View all {state.documents.length}
              </button>
            )}
          </section>
        )}

        {view !== "documents" && (
          <section aria-label="Recent chats">
            <SectionLabel>{view === "history" ? "All chats" : "Recent chats"}</SectionLabel>
            <div className="space-y-0.5">
              {chats.map((chat) => {
                const active = chat.id === state.activeChatId;
                return (
                  <div key={chat.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        dispatch({ type: "chat/select", id: chat.id });
                        onNavigate?.();
                      }}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2 py-2 pr-9 text-left text-sm transition-colors",
                        active
                          ? "bg-brand-500/10 font-medium text-fg ring-1 ring-brand-500/25 dark:bg-brand-500/[0.14]"
                          : "text-fg/80 hover:bg-surface-2 dark:hover:bg-white/[0.04]",
                      )}
                    >
                      <MessageSquare
                        className={cn("size-4 shrink-0", active ? "text-brand-500" : "text-subtle")}
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{chat.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "chat/delete", id: chat.id })}
                      aria-label={`Delete chat ${chat.title}`}
                      title="Delete chat"
                      className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-subtle opacity-0 transition hover:bg-surface hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100 dark:hover:bg-white/10"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                );
              })}
              {chats.length === 0 && <p className="px-2 py-2 text-xs text-subtle">No chats yet.</p>}
            </div>
          </section>
        )}
      </div>

      <div className="border-t border-line p-4">
        <div className="mb-2 flex items-baseline justify-between text-xs">
          <span className="text-muted">
            <span className="font-semibold text-fg">{questionsLeft}</span> of {dailyLimit} questions left today
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={questionsLeft} aria-valuemin={0} aria-valuemax={dailyLimit} aria-label="Questions left today">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-[width] duration-500"
            style={{ width: `${(questionsLeft / dailyLimit) * 100}%` }}
          />
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) uploadFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </aside>
  );
}
