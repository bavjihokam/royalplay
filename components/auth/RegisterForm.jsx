"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, Loader2, AlertCircle, Crown, Coins } from "lucide-react";
import { registerAction } from "@/app/actions/auth";

export function RegisterForm({ welcomeBonus = 1000 }) {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState(registerAction, null);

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
            Join RoyalPlay Free
          </h1>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rp-green/15 border border-rp-green/40 px-3 py-1 text-xs font-bold text-rp-green">
            <Coins className="w-3.5 h-3.5" />
            Includes ₹{welcomeBonus.toLocaleString("en-IN")} Welcome Bonus
          </div>
        </div>

        <form action={dispatch} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Username
            </label>
            <input
              type="text"
              name="username"
              required
              minLength={3}
              maxLength={24}
              placeholder="e.g. CricketKing99"
              className="rp-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="rp-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Password (8+ chars with letters & numbers)
            </label>
            <input
              type="password"
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Create a strong password"
              className="rp-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Confirm Password
            </label>
            <input
              type="password"
              name="confirmPassword"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Repeat password"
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
              <UserPlus className="w-4 h-4" />
            )}
            Create Free Account
          </button>
        </form>

        <div className="text-center text-xs text-rp-muted space-y-2 pt-2 border-t border-rp-border">
          <p>
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-rp-blue font-bold hover:underline"
            >
              Sign In
            </Link>
          </p>
          <p className="text-[11px] leading-relaxed">
            18+ Only · Play responsibly · Instant UPI Deposits &amp; Admin-Verified Payouts
          </p>
        </div>
      </div>
    </div>
  );
}
