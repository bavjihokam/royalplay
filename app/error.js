"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error("[RoyalPlay Error Boundary]", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="rp-card max-w-md w-full p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rp-red/15 border border-rp-red/30 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6 text-rp-red" />
        </div>
        <h2 className="text-xl font-bold">Something went wrong</h2>
        <p className="text-sm text-rp-muted">
          An unexpected error occurred while loading RoyalPlay. Your virtual coin
          wallet and data remain completely safe.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button type="button" onClick={() => reset()} className="rp-btn-primary">
            <RotateCcw className="w-4 h-4" />
            Try Again
          </button>
          <Link href="/" className="rp-btn-ghost">
            <Home className="w-4 h-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
