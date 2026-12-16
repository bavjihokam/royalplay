"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import {
  adminPreviewSettlementAction,
  adminConfirmSettlementAction,
} from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatCoins, formatDateTime } from "@/lib/utils";

export function ResultsSettlementClient({
  unsettledMarkets = [],
  settlements = [],
}) {
  const router = useRouter();
  const { toast } = useAppContext();

  const [selectedOptions, setSelectedOptions] = useState({});
  const [previews, setPreviews] = useState({});
  const [reasons, setReasons] = useState({});
  const [busyId, setBusyId] = useState("");

  const handlePreview = async (market, action = "settle") => {
    const winningOptionId = selectedOptions[market.id] || market.options?.[0]?.id;
    setBusyId(`prev_${market.id}`);
    const res = await adminPreviewSettlementAction({
      marketId: market.id,
      winningOptionId: action === "settle" ? winningOptionId : null,
      action,
    });
    setBusyId("");
    if (res.ok) {
      setPreviews((p) => ({ ...p, [market.id]: res.preview }));
    } else {
      toast.error(res.error);
    }
  };

  const handleConfirm = async (market) => {
    const preview = previews[market.id];
    if (!preview) {
      toast.error("Please preview settlement before confirming.");
      return;
    }
    setBusyId(`confirm_${market.id}`);
    const res = await adminConfirmSettlementAction({
      marketId: market.id,
      winningOptionId: preview.winningOption?.id || null,
      action: preview.action,
      reason: reasons[market.id] || `Official result verified for ${market.title}`,
    });
    setBusyId("");
    if (res.ok) {
      toast.success(
        `Settled ${market.title}! Credited ${formatCoins(
          res.settlement.totalRewardsCredited + res.settlement.totalRefunds
        )} VC across ${res.settlement.totalPredictions} predictions.`
      );
      setPreviews((p) => {
        const next = { ...p };
        delete next[market.id];
        return next;
      });
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-8">
      {/* Unsettled Markets Queue */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">
            Markets Ready for Result Resolution ({unsettledMarkets.length})
          </h2>
          <span className="text-xs text-rp-green flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Idempotent Settlement Guard Active (Zero Double Payouts)
          </span>
        </div>

        {unsettledMarkets.length === 0 ? (
          <div className="rp-card p-6 text-center text-xs text-rp-muted">
            All prediction markets have been resolved!
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {unsettledMarkets.map((mk) => {
              const chosenOpt =
                selectedOptions[mk.id] || mk.options?.[0]?.id || "";
              const preview = previews[mk.id];
              return (
                <div key={mk.id} className="rp-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-rp-blue">
                        {mk.matchTitle} ({mk.matchStatus.toUpperCase()})
                      </p>
                      <h3 className="text-sm font-extrabold text-white mt-0.5">
                        {mk.title}
                      </h3>
                      <p className="text-[11px] text-rp-muted mt-0.5">
                        Score: {mk.matchScore} · {mk.pendingCount} pending predictions
                      </p>
                    </div>
                    <span className="rounded-full bg-rp-bg border border-rp-border px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                      {mk.status}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs text-rp-muted block">
                      Select Winning Option
                    </label>
                    <select
                      value={chosenOpt}
                      onChange={(e) =>
                        setSelectedOptions((s) => ({
                          ...s,
                          [mk.id]: e.target.value,
                        }))
                      }
                      className="rp-input text-xs"
                    >
                      {(mk.options || []).map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label} ({Number(o.multiplier).toFixed(2)}x)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === `prev_${mk.id}`}
                      onClick={() => handlePreview(mk, "settle")}
                      className="rp-btn-blue text-xs py-2"
                    >
                      {busyId === `prev_${mk.id}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      Preview Rewards
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `prev_${mk.id}`}
                      onClick={() => handlePreview(mk, "void")}
                      className="rp-btn-ghost text-xs py-2 text-amber-300 border-amber-500/40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Preview Void & Refund
                    </button>
                  </div>

                  {preview ? (
                    <div className="rounded-xl bg-rp-bg border border-rp-green/40 p-4 space-y-3 text-xs">
                      <p className="font-bold text-rp-green">
                        Settlement Preview ({preview.action.toUpperCase()})
                        {preview.winningOption
                          ? ` — Winner: ${preview.winningOption.label}`
                          : " — Refund All Pending Entries"}
                      </p>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-lg bg-rp-surface p-2">
                          <span className="text-[10px] text-rp-muted block">
                            Won / Lost / Void
                          </span>
                          <span className="font-bold text-white">
                            {preview.wonCount} / {preview.lostCount} /{" "}
                            {preview.voidedCount}
                          </span>
                        </div>
                        <div className="rounded-lg bg-rp-surface p-2">
                          <span className="text-[10px] text-rp-muted block">
                            Staked
                          </span>
                          <span className="font-bold text-white">
                            {formatCoins(preview.totalPointsStaked)} VC
                          </span>
                        </div>
                        <div className="rounded-lg bg-rp-surface p-2">
                          <span className="text-[10px] text-rp-muted block">
                            To Credit
                          </span>
                          <span className="font-bold text-rp-green">
                            {formatCoins(
                              preview.totalRewardsCredited + preview.totalRefunds
                            )}{" "}
                            VC
                          </span>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={reasons[mk.id] || ""}
                        onChange={(e) =>
                          setReasons((r) => ({ ...r, [mk.id]: e.target.value }))
                        }
                        placeholder="Optional settlement audit note..."
                        className="rp-input text-xs py-2"
                      />
                      <button
                        type="button"
                        disabled={busyId === `confirm_${mk.id}`}
                        onClick={() => handleConfirm(mk)}
                        className="rp-btn-primary w-full text-xs"
                      >
                        {busyId === `confirm_${mk.id}` ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Confirm Idempotent Settlement
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Settlement Reports Table */}
      <section className="rp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-rp-border">
          <h2 className="text-base font-bold text-white">
            Completed Settlement Reports ({settlements.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Settled At</th>
                <th className="px-4 py-3">Market</th>
                <th className="px-4 py-3">Winning Outcome</th>
                <th className="px-4 py-3 text-right">Predictions (W/L/V)</th>
                <th className="px-4 py-3 text-right">Virtual Rewards</th>
                <th className="px-4 py-3">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {settlements.map((s) => (
                <tr key={s.id} className="hover:bg-rp-cardHover/40">
                  <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                    {formatDateTime(s.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-bold text-white">
                    {s.marketTitle}
                  </td>
                  <td className="px-4 py-3 text-rp-green font-semibold">
                    {s.winningOptionLabel}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-200">
                    {s.totalPredictions} ({s.wonCount}/{s.lostCount}/
                    {s.voidedCount})
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold text-rp-green">
                    {formatCoins(
                      Number(s.totalRewardsCredited || 0) +
                        Number(s.totalRefunds || 0)
                    )}{" "}
                    VC
                  </td>
                  <td className="px-4 py-3 text-rp-muted">
                    {s.settledByUsername}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
