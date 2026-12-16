"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Unlock, Save } from "lucide-react";
import {
  adminToggleMarketStatusAction,
  adminUpdateOptionMultiplierAction,
} from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";

export function MarketsManagerClient({ markets = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();
  const [multDrafts, setMultDrafts] = useState({});
  const [busyId, setBusyId] = useState("");

  const toggleMarket = async (mk) => {
    setBusyId(mk.id);
    const res = await adminToggleMarketStatusAction({
      marketId: mk.id,
      status: mk.status === "open" ? "closed" : "open",
    });
    setBusyId("");
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  };

  const saveMultiplier = async (opt) => {
    const val = Number(multDrafts[opt.id] ?? opt.multiplier);
    setBusyId(opt.id);
    const res = await adminUpdateOptionMultiplierAction({
      optionId: opt.id,
      multiplier: val,
    });
    setBusyId("");
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  };

  return (
    <div className="space-y-3">
      {markets.map((mk) => (
        <div key={mk.id} className="rp-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-rp-blue font-semibold">
                {mk.matchTitle} ({mk.sportSlug.toUpperCase()})
              </p>
              <h3 className="text-sm font-bold text-white">{mk.title}</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-rp-bg border border-rp-border px-2.5 py-0.5 text-[10px] font-bold uppercase text-rp-muted">
                {mk.status}
              </span>
              {mk.status === "open" || mk.status === "closed" ? (
                <button
                  type="button"
                  disabled={busyId === mk.id}
                  onClick={() => toggleMarket(mk)}
                  className="rp-btn-ghost py-1.5 px-3 text-xs"
                >
                  {mk.status === "open" ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-400" /> Close Market
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-rp-green" /> Open Market
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(mk.options || []).map((opt) => (
              <div
                key={opt.id}
                className="rounded-xl bg-rp-bg border border-rp-border p-2.5 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-white truncate">
                  {opt.label}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    step="0.05"
                    min="1.05"
                    max="50"
                    disabled={mk.status === "settled" || mk.status === "voided"}
                    value={multDrafts[opt.id] ?? opt.multiplier}
                    onChange={(e) =>
                      setMultDrafts((d) => ({ ...d, [opt.id]: e.target.value }))
                    }
                    className="w-20 rounded-lg bg-rp-surface border border-rp-border px-2 py-1 text-xs font-bold text-rp-green"
                  />
                  {mk.status === "open" || mk.status === "closed" ? (
                    <button
                      type="button"
                      disabled={busyId === opt.id}
                      onClick={() => saveMultiplier(opt)}
                      className="w-7 h-7 rounded-lg bg-rp-blue/20 hover:bg-rp-blue/35 text-blue-300 flex items-center justify-center"
                      title="Save simulation multiplier"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
