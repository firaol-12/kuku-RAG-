"use client";

import { useSyncExternalStore } from "react";
import { SIDEBAR_STORAGE_KEY as STORAGE_KEY } from "./sidebar-init";

const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "closed";
  } catch {
    return true;
  }
}

export function setSidebarOpen(open: boolean) {
  document.documentElement.dataset.sidebar = open ? "open" : "closed";
  try {
    localStorage.setItem(STORAGE_KEY, open ? "open" : "closed");
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

export function toggleSidebar() {
  setSidebarOpen(document.documentElement.dataset.sidebar === "closed");
}

/** Whether the desktop sidebar is expanded. Remembered across reloads. */
export function useSidebarOpen() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => true,
  );
}
