"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, Loader2, AlertCircle, Crown } from "lucide-react";
import { loginAction } from "@/app/actions/auth";

export function LoginForm({ nextPath = "/" }) {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState(loginAction, null);

  useEffect(() => {
    if (state?.ok && state.redirectTo) {
      router.push(state.redirectTo);
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="min-h-screen bg-rp-bg flex items-center justify-center p-4">
      <div className="rp-card max-w-md w-full p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 justify-center">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rp-green to-rp-blue flex items-center justify-center shadow-rp-glow">
              <Crown className="w-6 h-6 text-[#06140E]" />
            </div>
            <span className="text-2xl font-black">
              Royal<span className="text-rp-green">Play</span>
            </span>
          </Link>
          <h1 className="text-xl font-extrabold text-white pt-1">
            Welcome Back
          </h1>
          <p className="text-xs text-rp-muted">
            Sign in to access your virtual coin wallet and sports predictions.
          </p>
        </div>

        <form action={dispatch} className="space-y-4">
          <input type="hidden" name="next" value={nextPath} />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Email or Username
            </label>
            <input
              type="text"
              name="identifier"
              required
              autoComplete="username"
              placeholder="you@example.com or username"
              className="rp-input"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-rp-muted">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-rp-blue hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              className="rp-input"
            />
          </div>

          {state && !state.ok ? (
            <div className="rounded-xl bg-rp-red/10 border border-rp-red/30 p-3 text-xs text-rp-red flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="rp-btn-primary w-full py-3"
          >
            {pending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            Sign In to RoyalPlay
          </button>
        </form>

        <div className="text-center text-xs text-rp-muted space-y-2 pt-2 border-t border-rp-border">
          <p>
            New to RoyalPlay?{" "}
            <Link
              href="/register"
              className="text-rp-green font-bold hover:underline"
            >
              Create Free Account
            </Link>
          </p>
          <p className="text-[11px]">
            18+ Only · Play responsibly · Verified UPI INR Wallet
          </p>
        </div>
      </div>
    </div>
  );
}
