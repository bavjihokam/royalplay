"use client";

import { useActionState } from "react";
import Link from "next/link";
import { KeyRound, Loader2, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";
import { requestPasswordResetAction } from "@/app/actions/auth";

export default function ForgotPasswordPage() {
  const [state, dispatch, pending] = useActionState(
    requestPasswordResetAction,
    null
  );

  return (
    <div className="min-h-screen bg-rp-bg flex items-center justify-center p-4">
      <div className="rp-card max-w-md w-full p-6 sm:p-8 space-y-5">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-rp-muted hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>

        <div>
          <h1 className="text-xl font-black text-white">Reset Password</h1>
          <p className="text-xs text-rp-muted mt-1">
            Enter your registered email address to generate a 30-minute secure reset token.
          </p>
        </div>

        <form action={dispatch} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              required
              placeholder="you@example.com"
              className="rp-input"
            />
          </div>

          {state && !state.ok ? (
            <div className="rounded-xl bg-rp-red/10 border border-rp-red/30 p-3 text-xs text-rp-red flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          ) : null}

          {state?.ok ? (
            <div className="rounded-xl bg-rp-green/10 border border-rp-green/40 p-3.5 text-xs text-slate-200 space-y-2">
              <p className="flex items-center gap-2 font-bold text-rp-green">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {state.message}
              </p>
              {state.demoResetUrl ? (
                <Link
                  href={state.demoResetUrl}
                  className="inline-block font-bold text-rp-blue underline"
                >
                  Continue to Reset Password →
                </Link>
              ) : null}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="rp-btn-blue w-full py-3"
          >
            {pending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            Generate Reset Link
          </button>
        </form>
      </div>
    </div>
  );
}
