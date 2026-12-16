"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpFromLine,
  Building2,
  Smartphone,
  Loader2,
  Clock,
  CheckCircle2,
  XCircle,
  Lock,
} from "lucide-react";
import { submitWithdrawalRequestAction } from "@/app/actions/payments";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatINR, formatDateTime } from "@/lib/utils";

const QUICK_WITHDRAW = [200, 500, 1000, 2500, 5000];

export function WithdrawClient({ wallet, settings, initialRequests = [] }) {
  const router = useRouter();
  const { setBalance, toast } = useAppContext();

  const [available, setAvailable] = useState(Number(wallet?.balance || 0));
  const [locked, setLocked] = useState(Number(wallet?.lockedBalance || 0));
  const [method, setMethod] = useState("upi");
  const [amount, setAmount] = useState(String(settings.minWithdrawal || 200));
  const [upiId, setUpiId] = useState("");
  const [holderName, setHolderName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requests, setRequests] = useState(initialRequests);

  const numAmount = Math.max(0, Number(amount) || 0);
  const insufficient = numAmount > available;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    const res = await submitWithdrawalRequestAction({
      amount: numAmount,
      method,
      upiId,
      bankDetails:
        method === "bank" ? { holderName, accountNumber, ifsc } : null,
    });
    setSubmitting(false);

    if (res.ok) {
      toast.success(res.message);
      setAvailable(res.newBalance);
      setLocked((l) => l + numAmount);
      setBalance(res.newBalance);
      setRequests((prev) => [res.request, ...prev]);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Balance Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rp-card p-5 bg-gradient-to-br from-[#132920] to-rp-card border-rp-green/40">
          <p className="text-xs font-bold uppercase text-rp-green">
            Available for Withdrawal
          </p>
          <p className="text-3xl font-black text-white mt-1.5">
            {formatINR(available)}
          </p>
        </div>
        <div className="rp-card p-5">
          <p className="text-xs font-bold uppercase text-amber-400 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Locked in Pending Withdrawals
          </p>
          <p className="text-3xl font-black text-white mt-1.5">
            {formatINR(locked)}
          </p>
        </div>
      </div>

      {/* Request Form */}
      <form onSubmit={handleSubmit} className="rp-card p-5 sm:p-6 max-w-2xl space-y-5">
        <div className="flex items-center gap-2 bg-rp-bg p-1 rounded-xl border border-rp-border">
          <button
            type="button"
            onClick={() => setMethod("upi")}
            className={`flex-1 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              method === "upi"
                ? "bg-rp-green text-[#06140E]"
                : "text-rp-muted hover:text-white"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            UPI Payout
          </button>
          <button
            type="button"
            onClick={() => setMethod("bank")}
            className={`flex-1 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              method === "bank"
                ? "bg-rp-blue text-white"
                : "text-rp-muted hover:text-white"
            }`}
          >
            <Building2 className="w-4 h-4" />
            Bank IMPS / NEFT
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-rp-muted block">
            Withdrawal Amount (₹ INR) · Min {formatINR(settings.minWithdrawal || 200)} · Max{" "}
            {formatINR(settings.maxWithdrawal || 50000)}
          </label>
          <input
            type="number"
            min={settings.minWithdrawal || 200}
            max={settings.maxWithdrawal || 50000}
            step="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rp-input text-lg font-black"
          />
          <div className="grid grid-cols-5 gap-1.5">
            {QUICK_WITHDRAW.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmount(String(v))}
                className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                  Number(amount) === v
                    ? "bg-rp-blue/20 border-rp-blue text-white"
                    : "bg-rp-bg border-rp-border text-rp-muted hover:text-white"
                }`}
              >
                ₹{v}
              </button>
            ))}
          </div>
        </div>

        {method === "upi" ? (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Your Receiving UPI ID *
            </label>
            <input
              type="text"
              required
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g. yourname@okaxis or 9876543210@ybl"
              className="rp-input font-mono"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-rp-muted block">
                Account Holder Name *
              </label>
              <input
                type="text"
                required
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Full name as on bank passbook"
                className="rp-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-rp-muted block">
                Bank Account Number *
              </label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="9-18 digits"
                className="rp-input font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-rp-muted block">
                IFSC Code *
              </label>
              <input
                type="text"
                required
                maxLength={11}
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                placeholder="e.g. SBIN0001234"
                className="rp-input font-mono uppercase"
              />
            </div>
          </div>
        )}

        {insufficient ? (
          <p className="text-xs text-rp-red font-semibold">
            Insufficient available balance ({formatINR(available)} available).
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting || insufficient || numAmount <= 0}
          className="rp-btn-blue w-full py-3"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ArrowUpFromLine className="w-4 h-4" />
          )}
          Request Withdrawal ({formatINR(numAmount)})
        </button>

        <p className="text-[11px] text-rp-muted leading-relaxed">
          Requested funds are immediately locked from your available balance to
          prevent double-spend. If an admin rejects the request, the full ₹
          amount is automatically refunded to your wallet.
        </p>
      </form>

      {/* Withdrawal History */}
      <section className="rp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-rp-border">
          <h2 className="text-sm font-bold text-white">
            Your Withdrawal Requests ({requests.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payout UTR / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-rp-muted">
                    No withdrawal requests submitted yet.
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id} className="hover:bg-rp-cardHover/40">
                    <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-white whitespace-nowrap">
                      {formatINR(r.amount)}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-200">
                      {r.method === "upi"
                        ? r.upiId
                        : `${r.bankDetails?.holderName} · ****${String(
                            r.bankDetails?.accountNumber || ""
                          ).slice(-4)} (${r.bankDetails?.ifsc})`}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          r.status === "approved"
                            ? "bg-rp-green/15 text-rp-green border-rp-green/40"
                            : r.status === "rejected"
                            ? "bg-rp-red/15 text-rp-red border-rp-red/40"
                            : "bg-amber-500/15 text-amber-400 border-amber-500/40"
                        }`}
                      >
                        {r.status === "approved" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : r.status === "rejected" ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {r.status === "approved" ? "Paid" : r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-rp-muted">
                      {r.payoutUtr ? (
                        <span className="font-mono font-bold text-rp-green">
                          UTR: {r.payoutUtr}
                        </span>
                      ) : (
                        r.reviewNote || "Pending admin payout"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
