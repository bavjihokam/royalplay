"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, Loader2, ShieldCheck } from "lucide-react";
import { adminAdjustWalletAction } from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatINR, formatDateTime } from "@/lib/utils";

export function VirtualCoinsClient({ users = [], recentAdjustments = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();

  const [userId, setUserId] = useState(users[0]?.id || "");
  const [amount, setAmount] = useState("500");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const selectedUser = users.find((u) => u.id === userId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await adminAdjustWalletAction({
      userId,
      amount: Number(amount),
      reason,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(
        `Adjusted ${res.targetUsername}: ${res.amount > 0 ? "+" : ""}${formatINR(
          res.amount
        )} (New Balance: ${formatINR(res.balanceAfter)})`
      );
      setReason("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <form onSubmit={handleSubmit} className="rp-card p-5 lg:col-span-2 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Coins className="w-4 h-4 text-rp-green" />
          Admin Wallet Adjustment (INR ₹)
        </h2>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Select User
          </label>
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="rp-input text-xs"
            required
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username} ({u.email}) — {formatINR(u.balance)}
              </option>
            ))}
          </select>
        </div>

        {selectedUser ? (
          <div className="rounded-xl bg-rp-bg border border-rp-border p-3 flex items-center justify-between text-xs">
            <span className="text-rp-muted">Current INR Balance</span>
            <span className="font-black text-rp-green">
              {formatINR(selectedUser.balance)}
            </span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Adjustment Amount (+ to grant, - to deduct)
          </label>
          <input
            type="number"
            step="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rp-input font-bold"
          />
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {[250, 500, 1000, -100].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmount(String(v))}
                className="rounded-lg bg-rp-bg border border-rp-border py-1 text-[11px] font-bold text-rp-muted hover:text-white"
              >
                {v > 0 ? `+${v}` : v}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Mandatory Audit Reason
          </label>
          <input
            type="text"
            required
            minLength={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Weekend tournament demonstration bonus"
            className="rp-input"
          />
        </div>

        <button type="submit" disabled={busy} className="rp-btn-primary w-full">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Record Immutable Ledger Adjustment
        </button>

        <p className="text-[11px] text-rp-muted flex items-start gap-1.5">
          <ShieldCheck className="w-4 h-4 text-rp-blue shrink-0 mt-0.5" />
          Historical transactions cannot be edited or deleted. Every adjustment
          writes to both <code className="text-white">virtual_transactions</code>{" "}
          and <code className="text-white">admin_logs</code>.
        </p>
      </form>

      {/* Recent Adjustments Table */}
      <div className="rp-card lg:col-span-3 overflow-hidden">
        <div className="px-5 py-4 border-b border-rp-border">
          <h2 className="text-base font-bold text-white">
            Recent Admin Coin Adjustments
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {recentAdjustments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-rp-muted">
                    No administrative adjustments recorded yet.
                  </td>
                </tr>
              ) : (
                recentAdjustments.map((tx) => (
                  <tr key={tx.id} className="hover:bg-rp-cardHover/40">
                    <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-bold text-white">
                      {tx.username}
                    </td>
                    <td className="px-4 py-3 text-slate-200 max-w-xs truncate">
                      {tx.reason}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-extrabold ${
                        tx.amount >= 0 ? "text-rp-green" : "text-rp-red"
                      }`}
                    >
                      {tx.amount >= 0 ? "+" : ""}
                      {formatINR(tx.amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-white">
                      {formatINR(tx.balanceAfter)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
