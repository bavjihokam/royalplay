"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children, initialBalance = null, initialUnread = 0, user = null }) {
  const [toasts, setToasts] = useState([]);
  const [balance, setBalance] = useState(initialBalance);
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const [slipSelection, setSlipSelection] = useState(null);

  const pushToast = useCallback((message, type = "info") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openPredictionSlip = useCallback((selection) => {
    setSlipSelection(selection);
  }, []);

  const closePredictionSlip = useCallback(() => {
    setSlipSelection(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      balance,
      setBalance,
      unreadCount,
      setUnreadCount,
      slipSelection,
      openPredictionSlip,
      closePredictionSlip,
      toast: {
        success: (msg) => pushToast(msg, "success"),
        error: (msg) => pushToast(msg, "error"),
        info: (msg) => pushToast(msg, "info"),
      },
    }),
    [user, balance, unreadCount, slipSelection, openPredictionSlip, closePredictionSlip, pushToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-16 right-3 left-3 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-rp-card backdrop-blur-md transition-all ${
              t.type === "success"
                ? "bg-[#12261F]/95 border-rp-green/50 text-white"
                : t.type === "error"
                ? "bg-[#2A161A]/95 border-rp-red/50 text-white"
                : "bg-rp-card/95 border-rp-blue/50 text-white"
            }`}
          >
            {t.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-rp-green shrink-0 mt-0.5" />
            ) : t.type === "error" ? (
              <AlertCircle className="w-5 h-5 text-rp-red shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-rp-blue shrink-0 mt-0.5" />
            )}
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-rp-muted hover:text-white p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useAppContext must be used inside ToastProvider");
  }
  return ctx;
}
