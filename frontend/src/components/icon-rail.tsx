"use client";

import { Clock, FileText, LayoutGrid, MessageSquare, Settings } from "lucide-react";
import { setSidebarOpen } from "@/lib/sidebar-pref";
import { useDocAsk } from "@/lib/store";
import type { SidebarView } from "@/lib/types";
import { IconButton, Logo } from "./ui";
import { ThemeToggle } from "./theme-toggle";

const NAV: { view: SidebarView | "home"; label: string; icon: typeof LayoutGrid }[] = [
  { view: "home", label: "Home", icon: LayoutGrid },
  { view: "documents", label: "Documents", icon: FileText },
  { view: "history", label: "History", icon: Clock },
  { view: "chats", label: "Chats", icon: MessageSquare },
];

export function IconRail() {
  const { state, dispatch } = useDocAsk();

  return (
    <nav
      aria-label="Primary"
      className="hidden w-[60px] shrink-0 flex-col items-center gap-1 border-r border-line py-4 md:flex"
    >
      <Logo className="mb-5" />
      {NAV.map(({ view, label, icon: Icon }) => (
        <IconButton
          key={view}
          label={label}
          active={view !== "home" && state.sidebarView === view}
          onClick={() => {
            if (view === "home") {
              dispatch({ type: "chat/new" });
              dispatch({ type: "sidebar/view", view: "chats" });
            } else {
              dispatch({ type: "sidebar/view", view });
              setSidebarOpen(true);
            }
          }}
        >
          <Icon className="size-[18px]" strokeWidth={1.75} />
        </IconButton>
      ))}
      <div className="mt-auto flex flex-col items-center gap-1">
        <ThemeToggle />
        <IconButton label="Settings">
          <Settings className="size-[18px]" strokeWidth={1.75} />
        </IconButton>
      </div>
    </nav>
  );
}
