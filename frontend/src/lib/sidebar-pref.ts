"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "docask-sidebar";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "closed";
  } catch {
    return true;
  }
}

export function setSidebarOpen(open: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, open ? "open" : "closed");
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

export function toggleSidebar() {
  setSidebarOpen(!read());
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
