"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  Coins,
  Sparkles,
  ShieldCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useAppContext } from "@/components/ui/ToastProvider";
import { submitPredictionAction } from "@/app/actions/predictions";
import {
  calculatePotentialReward,
  calculateNetResult,
  formatINR,
} from "@/lib/utils";

const QUICK_AMOUNTS = [50, 100, 250, 500, 1000];

export function PredictionSlipModal() {
  const router = useRouter();
  const {
    user,
    balance,
    setBalance,
    slipSelection,
    closePredictionSlip,
    toast,
  } = useAppContext();

  const [points, setPoints] = useState("100");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  useEffect(() => {
    if (slipSelection) {
      setError("");
      setSuccessInfo(null);
      setIdempotencyKey(
        `slip_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
      );
    }
  }, [slipSelection]);

  if (!slipSelection) return null;

  const numPoints = Number(points) || 0;
  const multiplier = Number(slipSelection.multiplier || 1);
  const potentialReward = calculatePotentialReward(numPoints, multiplier);
  const netResult = calculateNetResult(potentialReward, numPoints);
  const availableBalance = Number(balance ?? 0);
  const insufficient = user && numPoints > availableBalance;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      router.push(`/login?next=/match/${slipSelection.matchId}`);
      closePredictionSlip();
      return;
    }
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await submitPredictionAction({
        matchId: slipSelection.matchId,
        marketId: slipSelection.marketId,
        optionId: slipSelection.optionId,
        points: numPoints,
        idempotencyKey,
      });

      if (!res.ok) {
        setError(res.error || "Could not submit prediction.");
        toast.error(res.error || "Prediction submission failed.");
      } else {
        if (typeof res.newBalance === "number") {
          setBalance(res.newBalance);
        }
        setSuccessInfo(res.prediction);
        toast.success(
          `Prediction locked! Potential payout: ${formatINR(
            res.prediction.potentialReward
          )}`
        );
        router.refresh();
      }
    } catch {
      setError("Network error while submitting prediction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closePredictionSlip();
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-rp-surface border border-rp-border shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-rp-card border-b border-rp-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rp-green/15 border border-rp-green/35 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-rp-green" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Sports Prediction Slip
              </h3>
              <p className="text-[11px] text-rp-muted">
                INR (₹) Server-Verified Entry
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closePredictionSlip}
            className="w-8 h-8 rounded-lg hover:bg-rp-surface flex items-center justify-center text-rp-muted hover:text-white"
            aria-label="Close slip"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Selected market card */}
          <div className="rounded-xl bg-rp-bg border border-rp-border p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-rp-muted truncate">
                {slipSelection.matchTitle}
              </span>
              <span className="text-xs font-extrabold text-rp-green bg-rp-green/15 border border-rp-green/30 rounded-md px-2 py-0.5 shrink-0">
                {multiplier.toFixed(2)}x
              </span>
            </div>
            <p className="text-xs font-medium text-rp-blue">
              {slipSelection.marketTitle}
            </p>
            <p className="text-sm font-bold text-white">
              Selection: {slipSelection.optionLabel}
            </p>
          </div>

          {successInfo ? (
            <div className="rounded-xl bg-rp-green/10 border border-rp-green/40 p-4 space-y-3 text-center">
              <CheckCircle2 className="w-10 h-10 text-rp-green mx-auto" />
              <div>
                <h4 className="font-bold text-white">Prediction Confirmed!</h4>
                <p className="text-xs text-rp-muted mt-1">
                  {formatINR(successInfo.points)} staked at{" "}
                  {Number(successInfo.multiplier).toFixed(2)}x multiplier.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs bg-rp-bg rounded-xl p-2.5 border border-rp-border">
                <div>
                  <span className="text-rp-muted block">Potential Payout</span>
                  <span className="font-bold text-rp-green">
                    {formatINR(successInfo.potentialReward)}
                  </span>
                </div>
                <div>
                  <span className="text-rp-muted block">Net Profit</span>
                  <span className="font-bold text-white">
                    +{formatINR(successInfo.netResult)}
                  </span>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <Link
                  href="/my-predictions"
                  onClick={closePredictionSlip}
                  className="rp-btn-primary flex-1 text-xs"
                >
                  View My Predictions
                </Link>
                <button
                  type="button"
                  onClick={closePredictionSlip}
                  className="rp-btn-ghost flex-1 text-xs"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {user ? (
                <div className="flex items-center justify-between text-xs bg-rp-card/60 rounded-xl px-3.5 py-2.5 border border-rp-border">
                  <span className="text-rp-muted">Available INR Balance</span>
                  <span className="font-bold text-rp-green flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    {formatINR(availableBalance)}
                  </span>
                </div>
              ) : (
                <div className="rounded-xl bg-rp-blue/10 border border-rp-blue/30 p-3 text-xs text-blue-200 flex items-center justify-between gap-2">
                  <span>Sign in to place predictions from your INR wallet.</span>
                  <Link
                    href={`/login?next=/match/${slipSelection.matchId}`}
                    onClick={closePredictionSlip}
                    className="font-bold text-white underline shrink-0"
                  >
                    Sign In
                  </Link>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-semibold text-rp-muted block">
                  Stake Amount (₹ INR)
                </label>
                <input
                  type="number"
                  min={10}
                  max={25000}
                  step={1}
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                  className="rp-input text-base font-bold"
                  placeholder="Enter stake in ₹ (e.g. 100)"
                  required
                />
                <div className="grid grid-cols-5 gap-1.5">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setPoints(String(amt))}
                      className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                        Number(points) === amt
                          ? "bg-rp-green/20 border-rp-green text-rp-green"
                          : "bg-rp-bg border-rp-border text-rp-muted hover:text-white"
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reward formula readout */}
              <div className="rounded-xl bg-rp-bg border border-rp-border p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-rp-muted">Payout Calculation</span>
                  <span className="font-mono text-slate-300">
                    ₹{numPoints} × {multiplier.toFixed(2)}x
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-rp-muted">Potential Payout</span>
                  <span className="text-sm font-extrabold text-rp-green">
                    {formatINR(potentialReward)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-rp-border pt-2">
                  <span className="text-rp-muted">Net Profit if Won</span>
                  <span className="font-bold text-white">
                    +{formatINR(netResult)}
                  </span>
                </div>
              </div>

              {insufficient ? (
                <div className="flex items-center justify-between gap-2 text-xs text-rp-red bg-rp-red/10 border border-rp-red/30 rounded-xl p-2.5">
                  <span className="flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Insufficient balance ({formatINR(availableBalance)}).
                  </span>
                  <Link
                    href="/deposit"
                    onClick={closePredictionSlip}
                    className="font-bold text-rp-green underline shrink-0"
                  >
                    Deposit UPI
                  </Link>
                </div>
              ) : null}

              {error ? (
                <div className="flex items-center gap-2 text-xs text-rp-red bg-rp-red/10 border border-rp-red/30 rounded-xl p-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting || (Boolean(user) && (insufficient || numPoints < 10))}
                className="rp-btn-primary w-full py-3 text-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirming on Server...
                  </>
                ) : user ? (
                  `Confirm Prediction (${formatINR(numPoints)})`
                ) : (
                  "Sign In to Submit Prediction"
                )}
              </button>

              <p className="text-[11px] text-rp-muted leading-relaxed flex items-start gap-1.5">
                <ShieldCheck className="w-4 h-4 text-rp-blue shrink-0 mt-0.5" />
                <span>
                  All stakes and payouts are calculated atomically on the server
                  and recorded in your immutable INR transaction ledger.
                </span>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
