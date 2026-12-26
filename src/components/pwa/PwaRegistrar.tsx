"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "vk_pwa_install_dismissed_at";

export default function PwaRegistrar() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/travel-sw.js").catch(() => {
        // Ignore registration errors in unsupported environments
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      try {
        const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || "0");
        // Do not re-prompt within 7 days of dismissal
        if (dismissedAt && Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000) {
          return;
        }
      } catch {
        // ignore storage errors
      }
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowBanner(true);
    };

    const handleAppInstalled = () => {
      setShowBanner(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "dismissed") {
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {}
    }
    setDeferredPrompt(null);
    setShowBanner(false);
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setShowBanner(false);
  };

  if (!showBanner || !deferredPrompt) return null;

  return (
    <div className="fixed bottom-4 left-3 right-3 z-40 mx-auto max-w-md rounded-2xl border border-kokan-green/25 bg-white p-3.5 shadow-xl sm:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icons/icon-192.png"
            alt="Visit Kokan"
            className="h-10 w-10 rounded-xl shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-kokan-earth truncate">
              Install Visit Kokan App
            </p>
            <p className="text-[11px] text-kokan-earth/60 truncate">
              Quick access to treks, maps &amp; stays
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1 rounded-xl bg-kokan-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-kokan-green/90"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="rounded-lg p-1.5 text-kokan-earth/45 hover:bg-slate-100 hover:text-kokan-earth"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
