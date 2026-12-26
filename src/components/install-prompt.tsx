"use client";
import { Download, Share, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "./ui";

/** Chromium's install event. Not in the TypeScript DOM types yet. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "kuku-install-dismissed";
const DISMISS_DAYS = 14;
const SHOW_DELAY_MS = 3000;

function isInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/** iPhone/iPad Safari has no install event; users install from the Share menu. */
function isIosSafari() {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
}

/**
 * Registers the service worker and shows an "Install Kuku" banner at the bottom of the screen.
 * Chrome, Edge and Android get a one-tap Install button; iOS Safari gets Share → Add to Home Screen steps.
 * Hidden when the app is already installed, and for 14 days after the user closes it.
 */
export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<"hidden" | "button" | "ios">("hidden");

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
    if (isInstalled() || recentlyDismissed()) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const showSoon = (next: "button" | "ios") => {
      clearTimeout(timer);
      timer = setTimeout(() => setMode(next), SHOW_DELAY_MS);
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault(); // keep the browser's mini-bar away; we show our own banner
      setInstallEvent(e as BeforeInstallPromptEvent);
      showSoon("button");
    };
    const onInstalled = () => {
      setMode("hidden");
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    if (isIosSafari()) showSoon("ios");

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    setMode("hidden");
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* storage unavailable */
    }
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    setInstallEvent(null); // the event can only be used once
    if (outcome === "accepted") setMode("hidden");
    else dismiss();
  };

  if (mode === "hidden") return null;

  return (
    <div
      role="dialog"
      aria-label="Install Kuku"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[55] animate-fade-up sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px]"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-line-strong bg-elevated p-3 pr-2 shadow-2xl shadow-black/30 backdrop-blur-xl">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-500/10">
          <Logo className="size-8" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-fg">Install Kuku</p>
          {mode === "button" ? (
            <p className="text-xs leading-snug text-muted">Open it from your home screen, like an app.</p>
          ) : (
            <p className="text-xs leading-snug text-muted">
              Tap <Share className="inline size-3.5 -translate-y-px" aria-label="Share" /> then{" "}
              <span className="font-medium text-fg">Add to Home Screen</span>.
            </p>
          )}
        </div>
        {mode === "button" && (
          <button
            type="button"
            onClick={install}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <Download className="size-4" />
            Install
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Not now"
          title="Not now"
          className="grid size-8 shrink-0 place-items-center rounded-lg text-subtle transition-colors hover:bg-surface-2 hover:text-fg dark:hover:bg-white/5"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
