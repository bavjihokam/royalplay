"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

export function PwaRegistrar() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {});
    }

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } catch {
      // ignored
    }
    setDeferredPrompt(null);
  };

  if (!deferredPrompt || dismissed) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:w-80 z-40 rounded-2xl bg-rp-card border border-rp-green/40 p-3.5 shadow-rp-glow flex items-center gap-3">
      <img
        src="/icons/icon-192.png"
        alt="RoyalPlay"
        className="w-10 h-10 rounded-xl shrink-0 border border-rp-border"
      />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white">Install RoyalPlay App</p>
        <p className="text-[11px] text-rp-muted truncate">
          Fast Android PWA with offline fallback
        </p>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="rounded-lg bg-rp-green hover:bg-rp-greenDark text-[#06140E] px-3 py-1.5 text-xs font-bold flex items-center gap-1 shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-rp-muted hover:text-white p-1"
        aria-label="Close install prompt"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
