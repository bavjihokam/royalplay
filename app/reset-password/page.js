"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { resetPasswordAction } from "@/app/actions/auth";

function ResetFormInner() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [state, dispatch, pending] = useActionState(resetPasswordAction, null);

  return (
    <div className="min-h-screen bg-rp-bg flex items-center justify-center p-4">
      <div className="rp-card max-w-md w-full p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-xl font-black text-white">Choose New Password</h1>
          <p className="text-xs text-rp-muted mt-1">
            Enter your reset token and a new password (8+ chars, letters & numbers).
          </p>
        </div>

        <form action={dispatch} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Reset Token
            </label>
            <input
              type="text"
              name="token"
              defaultValue={token}
              required
              className="rp-input font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              New Password
            </label>
            <input
              type="password"
              name="password"
              required
              minLength={8}
              className="rp-input"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Confirm New Password
            </label>
            <input
              type="password"
              name="confirmPassword"
              required
              minLength={8}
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
            <div className="rounded-xl bg-rp-green/10 border border-rp-green/40 p-3.5 text-xs space-y-2">
              <p className="flex items-center gap-2 font-bold text-rp-green">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {state.message}
              </p>
              <Link href="/login" className="rp-btn-primary w-full text-xs">
                Sign In Now
              </Link>
            </div>
          ) : (
            <button
              type="submit"
              disabled={pending}
              className="rp-btn-primary w-full py-3"
            >
              {pending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              Save New Password
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-rp-bg" />}>
      <ResetFormInner />
    </Suspense>
  );
}
