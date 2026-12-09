"use client";

import {
  ChevronDown,
  FileText,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { ACCEPTED_TYPES } from "@/lib/api";
import { setSidebarOpen, toggleSidebar, useSidebarOpen } from "@/lib/sidebar-pref";
import { useKutkut } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DocumentRow } from "./document-row";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./ui";

export const USER_NAME = "Firaol";
const USER_PLAN = "Free";
const DOCS_PREVIEW = 5;
const CHATS_PREVIEW = 8;

interface SidebarProps {
  /** Set when rendered as the mobile drawer: closes it after navigating. */
  onClose?: () => void;
  className?: string;
}

/**
 * Claude-style sidebar. On desktop it collapses to an icon-only rail; the
 * `collapsed:` variant (driven by <html data-sidebar>) handles the visuals.
 */
export function Sidebar({ onClose, className }: SidebarProps) {
  const { state, dispatch, uploadFiles, questionsLeft, dailyLimit } = useKutkut();
  const sidebarOpen = useSidebarOpen();
  const fileRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [docsOpen, setDocsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [allDocs, setAllDocs] = useState(false);
  const [allChats, setAllChats] = useState(false);

  const isDrawer = !!onClose;
  const q = query.trim().toLowerCase();
  const matchedDocs = state.documents.filter((d) => !q || d.name.toLowerCase().includes(q));
  const matchedChats = state.chats.filter((c) => !q || c.title.toLowerCase().includes(q));
  const docs = allDocs || q ? matchedDocs : matchedDocs.slice(0, DOCS_PREVIEW);
  const chats = allChats || q ? matchedChats : matchedChats.slice(0, CHATS_PREVIEW);

  /** From the icon rail, actions that need the full panel expand it first. */
  const expand = () => {
    if (!isDrawer) setSidebarOpen(true);
  };

  const openSearch = () => {
    expand();
    setSearching(true);
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        "flex h-full shrink-0 flex-col overflow-hidden border-r border-line bg-surface-2/60 dark:bg-white/[0.015]",
        "w-[272px] transition-[width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] collapsed:w-[60px]",
        className,
      )}
    >
      {/* Brand + toggle */}
      <div className="flex h-14 shrink-0 items-center gap-2 px-3 collapsed:justify-center collapsed:px-0">
        <button
          type="button"
          onClick={isDrawer ? onClose : toggleSidebar}
          aria-label={isDrawer ? "Close sidebar" : sidebarOpen ? "Hide sidebar (Ctrl+B)" : "Show sidebar (Ctrl+B)"}
          title={isDrawer ? "Close sidebar" : sidebarOpen ? "Hide sidebar (Ctrl+B)" : "Show sidebar (Ctrl+B)"}
          aria-expanded={isDrawer ? true : sidebarOpen}
          className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-fg focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-white/5"
        >
          <PanelLeftClose className="size-[18px] collapsed:hidden" strokeWidth={1.75} />
          <PanelLeftOpen className="hidden size-[18px] collapsed:block" strokeWidth={1.75} />
        </button>
        <span className="flex min-w-0 items-center gap-2 collapsed:hidden">
          <Logo className="size-7" />
          <span className="truncate font-brand text-[22px] font-semibold leading-none tracking-tight">kutkut</span>
        </span>
      </div>

      {/* Primary actions */}
      <nav aria-label="Actions" className="shrink-0 space-y-0.5 px-2 pb-2">
        <NavItem
          icon={Plus}
          label="New chat"
          hint="Ctrl K"
          onClick={() => {
            dispatch({ type: "chat/new" });
            onClose?.();
          }}
          emphasis
        />
        <NavItem icon={Search} label="Search" onClick={searching ? () => searchRef.current?.focus() : openSearch} />
        <NavItem icon={Upload} label="Upload document" onClick={() => fileRef.current?.click()} />
        {/* Section shortcuts: only shown on the icon rail, where the lists are hidden */}
        <div className="hidden collapsed:block">
          <NavItem icon={FileText} label="Documents" onClick={() => { expand(); setDocsOpen(true); }} />
          <NavItem icon={MessageSquare} label="Chats" onClick={() => { expand(); setChatsOpen(true); }} />
        </div>
      </nav>

      {/* Scrollable lists, hidden on the icon rail */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 collapsed:hidden">
        {searching && (
          <div className="relative mb-1 mt-1 animate-fade-in">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  setSearching(false);
                }
              }}
              placeholder="Search chats and documents"
              aria-label="Search chats and documents"
              className="h-9 w-full rounded-lg border border-line-strong bg-surface pl-8 pr-8 text-sm outline-none transition placeholder:text-subtle focus:border-brand-500/60 focus:shadow-[0_0_0_3px_rgb(69_88_255/0.12)] dark:bg-white/[0.03]"
            />
            <button
              type="button"
              aria-label="Close search"
              onClick={() => {
                setQuery("");
                setSearching(false);
              }}
              className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-subtle hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <Section
          title="Documents"
          count={state.documents.length}
          open={docsOpen}
          onToggle={() => setDocsOpen((o) => !o)}
          action={
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Upload document"
              title="Upload document"
              className="grid size-7 place-items-center rounded-md text-subtle transition hover:bg-surface hover:text-fg dark:hover:bg-white/5"
            >
              <Plus className="size-4" />
            </button>
          }
        >
          {docs.map((doc) => (
            <DocumentRow key={doc.id} doc={doc} />
          ))}
          {docs.length === 0 && <Empty>{q ? "No matching documents." : "No documents yet. Upload one to start."}</Empty>}
          {!q && matchedDocs.length > DOCS_PREVIEW && (
            <ViewAll expanded={allDocs} onClick={() => setAllDocs((v) => !v)} />
          )}
        </Section>

        <Section title="Chats" count={state.chats.length} open={chatsOpen} onToggle={() => setChatsOpen((o) => !o)}>
          {chats.map((chat) => {
            const active = chat.id === state.activeChatId;
            return (
              <div key={chat.id} className="group relative">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: "chat/select", id: chat.id });
                    onClose?.();
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 pr-9 text-left text-sm transition-colors",
                    active
                      ? "bg-brand-500/10 font-medium text-fg dark:bg-brand-500/[0.14]"
                      : "text-fg/75 hover:bg-surface hover:text-fg dark:hover:bg-white/[0.04]",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      active ? "bg-brand-500" : "border border-line-strong",
                    )}
                  />
                  <span className="truncate">{chat.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "chat/delete", id: chat.id })}
                  aria-label={`Delete chat ${chat.title}`}
                  title="Delete chat"
                  className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-subtle opacity-0 transition hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            );
          })}
          {chats.length === 0 && <Empty>{q ? "No matching chats." : "No chats yet."}</Empty>}
          {!q && matchedChats.length > CHATS_PREVIEW && (
            <ViewAll expanded={allChats} onClick={() => setAllChats((v) => !v)} />
          )}
        </Section>
      </div>

      {/* Footer: quota + profile */}
      <div className="mt-auto shrink-0 border-t border-line p-2">
        <div className="px-2.5 pb-2.5 pt-1.5 collapsed:hidden">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted">
            <span>Questions today</span>
            <span>
              <span className="font-semibold text-fg">{questionsLeft}</span> / {dailyLimit} left
            </span>
          </div>
          <div
            className="h-1 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-valuenow={questionsLeft}
            aria-valuemin={0}
            aria-valuemax={dailyLimit}
            aria-label="Questions left today"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-[width] duration-500"
              style={{ width: `${(questionsLeft / dailyLimit) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1 collapsed:flex-col-reverse">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 collapsed:flex-none collapsed:px-0">
            <span
              className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-500 text-xs font-bold text-white"
              title={`${USER_NAME} · ${USER_PLAN}`}
            >
              {USER_NAME[0]}
            </span>
            <span className="min-w-0 truncate text-sm collapsed:hidden">
              <span className="font-medium">{USER_NAME}</span>
              <span className="text-subtle"> · {USER_PLAN}</span>
            </span>
          </div>
          <ThemeToggle />
        </div>
      </div>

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
    </aside>
  );
}

function NavItem({
  icon: Icon,
  label,
  hint,
  onClick,
  emphasis,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  onClick: () => void;
  emphasis?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={cn(
        "group flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-fg/85 transition-colors",
        "hover:bg-surface hover:text-fg focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-white/5",
        "collapsed:mx-auto collapsed:w-9 collapsed:justify-center collapsed:px-0",
      )}
    >
      <span
        className={cn(
          "grid shrink-0 place-items-center",
          emphasis && "size-6 rounded-full bg-brand-500 text-white shadow-[0_2px_10px_-2px_rgb(69_88_255/0.8)]",
        )}
      >
        <Icon className={emphasis ? "size-3.5" : "size-[18px]"} strokeWidth={emphasis ? 2.5 : 1.75} />
      </span>
      <span className={cn("truncate collapsed:hidden", emphasis && "font-medium")}>{label}</span>
      {hint && (
        <kbd className="ml-auto rounded border border-line px-1.5 py-0.5 font-sans text-[10px] text-subtle opacity-0 transition group-hover:opacity-100 collapsed:hidden">
          {hint}
        </kbd>
      )}
    </button>
  );
}

function Section({
  title,
  count,
  open,
  onToggle,
  action,
  children,
}: {
  title: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="mt-3">
      <div className="flex items-center justify-between pl-2.5 pr-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex h-8 items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-fg"
        >
          {title}
          <span className="text-[11px] text-subtle">{count}</span>
          <ChevronDown className={cn("size-3.5 transition-transform", !open && "-rotate-90")} />
        </button>
        {action}
      </div>
      {open && <div className="mt-0.5 space-y-0.5">{children}</div>}
    </section>
  );
}

function ViewAll({ expanded, onClick }: { expanded: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="px-2.5 py-1.5 text-[13px] text-muted transition hover:text-fg"
    >
      {expanded ? "Show less" : "View all"}
    </button>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="px-2.5 py-2 text-xs text-subtle">{children}</p>;
}
