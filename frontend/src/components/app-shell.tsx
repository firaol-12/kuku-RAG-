"use client";

import { AlertCircle, CheckCircle2, FileText, Info, PanelLeftClose, PanelLeftOpen, UploadCloud, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toggleSidebar, useSidebarOpen } from "@/lib/sidebar-pref";
import { DocAskProvider, useDocAsk } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Composer } from "./composer";
import { EmptyState } from "./empty-state";
import { IconRail } from "./icon-rail";
import { MessageList } from "./message-list";
import { Sidebar } from "./sidebar";
import { SourcesPanel } from "./sources-panel";
import { ThemeToggle } from "./theme-toggle";
import { IconButton } from "./ui";

const USER_NAME = "Firaol";

export function AppShell() {
  return (
    <DocAskProvider>
      <Shell />
    </DocAskProvider>
  );
}

function Shell() {
  const { state, dispatch, activeChat, uploadFiles } = useDocAsk();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const sidebarOpen = useSidebarOpen();
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  // Ctrl/Cmd + K starts a new chat, Ctrl/Cmd + B shows or hides the sidebar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        dispatch({ type: "chat/new" });
      } else if (key === "b") {
        e.preventDefault();
        if (window.matchMedia("(min-width: 64rem)").matches) toggleSidebar();
        else setDrawerOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  const scopeDocs = state.documents.filter((d) => state.scope.includes(d.id));

  return (
    <div className="relative flex h-dvh overflow-hidden bg-bg">
      <div
        className="relative flex min-w-0 flex-1 overflow-hidden"
        onDragEnter={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files);
        }}
      >
        <IconRail />
        {/* Desktop sidebar: collapses to zero width; `inert` keeps hidden controls out of tab order */}
        <div
          id="sidebar"
          inert={!sidebarOpen}
          className={cn(
            "hidden shrink-0 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] lg:block",
            sidebarOpen ? "w-[260px]" : "w-0",
          )}
        >
          <Sidebar className="flex h-full" />
        </div>

        {/* Mobile / tablet drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-sm"
            />
            <div className="relative flex animate-slide-in-left bg-bg shadow-2xl">
              <Sidebar onNavigate={() => setDrawerOpen(false)} className="flex" />
            </div>
          </div>
        )}

        <main className="relative flex min-w-0 flex-1 flex-col">
          {/* Soft top light in the main pane */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 h-72 w-[70%] -translate-x-1/2 rounded-full bg-brand-500/10 blur-3xl dark:bg-brand-500/[0.14]"
          />

          <header className="relative z-10 flex items-center gap-3 border-b border-line px-4 py-3 sm:px-6 sm:py-3.5">
            <IconButton label="Open menu" className="lg:hidden" onClick={() => setDrawerOpen(true)}>
              <PanelLeftOpen className="size-[18px]" strokeWidth={1.75} />
            </IconButton>
            <IconButton
              label={`${sidebarOpen ? "Hide" : "Show"} sidebar (Ctrl+B)`}
              aria-controls="sidebar"
              aria-expanded={sidebarOpen}
              className="hidden lg:grid"
              onClick={toggleSidebar}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="size-[18px]" strokeWidth={1.75} />
              ) : (
                <PanelLeftOpen className="size-[18px]" strokeWidth={1.75} />
              )}
            </IconButton>
            <div className="min-w-0 flex-1">
              {activeChat ? (
                <>
                  <h1 className="truncate text-[15px] font-semibold">{activeChat.title}</h1>
                  <p className="flex items-center gap-1.5 truncate text-xs text-muted">
                    <FileText className="size-3 shrink-0" />
                    {scopeDocs.length ? scopeDocs.map((d) => d.name).join(", ") : "No documents selected"}
                  </p>
                </>
              ) : (
                <>
                  <h1 className="truncate text-[15px] font-semibold">Welcome back, {USER_NAME}</h1>
                  <p className="hidden truncate text-xs text-muted sm:block">
                    Ask questions about your documents and get cited answers.
                  </p>
                </>
              )}
            </div>
            <div className="md:hidden">
              <ThemeToggle />
            </div>
            <button
              type="button"
              className="flex items-center gap-2 rounded-xl border border-line-strong bg-surface py-1.5 pl-1.5 pr-3 text-sm font-medium transition hover:border-brand-500/40 dark:bg-white/[0.03]"
            >
              <span className="grid size-7 place-items-center rounded-full bg-brand-500 text-xs font-bold text-white">
                {USER_NAME[0]}
              </span>
              <span className="hidden sm:inline">{USER_NAME}</span>
            </button>
          </header>

          <div className="relative flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto">
                {activeChat && activeChat.messages.length > 0 ? (
                  <MessageList messages={activeChat.messages} />
                ) : (
                  <EmptyState />
                )}
              </div>
              {activeChat && activeChat.messages.length > 0 && (
                <div className="relative px-4 pb-4 pt-2 sm:px-6">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-bg to-transparent"
                  />
                  <div className="mx-auto max-w-[760px]">
                    <Composer compact />
                    <p className="mt-2 text-center text-[11px] text-subtle">
                      Answers are generated from your documents. Check the source passages for important decisions.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <SourcesPanel />
          </div>
        </main>

        {dragging && (
          <div className="pointer-events-none absolute inset-3 z-50 grid animate-fade-in place-items-center rounded-[22px] border-2 border-dashed border-brand-500 bg-brand-500/10 backdrop-blur-md">
            <div className="text-center">
              <UploadCloud className="mx-auto mb-3 size-10 text-brand-500" />
              <p className="text-lg font-semibold">Drop to upload</p>
              <p className="text-sm text-muted">PDF, DOCX, TXT or MD · up to 25 MB</p>
            </div>
          </div>
        )}
      </div>

      <Toasts />
    </div>
  );
}

function Toasts() {
  const { state, dispatch } = useDocAsk();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      {state.notices.map((n) => {
        const Icon = n.tone === "success" ? CheckCircle2 : n.tone === "error" ? AlertCircle : Info;
        return (
          <div
            key={n.id}
            role="status"
            className="pointer-events-auto flex max-w-[90vw] animate-fade-up items-center gap-2.5 rounded-xl border border-line-strong bg-elevated px-3.5 py-2.5 text-sm shadow-xl shadow-black/20"
          >
            <Icon
              className={cn(
                "size-4 shrink-0",
                n.tone === "success" ? "text-emerald-500" : n.tone === "error" ? "text-red-500" : "text-brand-500",
              )}
            />
            <span>{n.text}</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dispatch({ type: "notice/dismiss", id: n.id })}
              className="ml-1 text-subtle hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
