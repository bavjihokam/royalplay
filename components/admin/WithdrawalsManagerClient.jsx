"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Copy,
  Loader2,
  Clock,
} from "lucide-react";
import { adminReviewWithdrawalAction } from "@/app/actions/payments";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatINR, formatDateTime } from "@/lib/utils";

export function WithdrawalsManagerClient({ requests = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();

  const [busyId, setBusyId] = useState("");
  const [approveTarget, setApproveTarget] = useState(null);
  const [payoutUtr, setPayoutUtr] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied: ${text}`);
    } catch {
      toast.info(text);
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    setBusyId(approveTarget.id);
    const res = await adminReviewWithdrawalAction({
      requestId: approveTarget.id,
      decision: "approved",
      payoutUtr,
      reviewNote: `Paid via ${approveTarget.method.toUpperCase()}`,
    });
    setBusyId("");
    if (res.ok) {
      toast.success(res.message);
      setApproveTarget(null);
      setPayoutUtr("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    const res = await adminReviewWithdrawalAction({
      requestId: rejectTarget.id,
      decision: "rejected",
      reviewNote: rejectReason,
    });
    setBusyId("");
    if (res.ok) {
      toast.success(res.message);
      setRejectTarget(null);
      setRejectReason("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payout Destination</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-rp-muted">
                    No withdrawal requests found in this filter.
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id} className="hover:bg-rp-cardHover/40">
                    <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-white">{r.username}</p>
                      <p className="text-[11px] text-rp-muted">{r.userEmail}</p>
                    </td>
                    <td className="px-4 py-3 font-black text-white text-sm whitespace-nowrap">
                      {formatINR(r.amount)}
                    </td>
                    <td className="px-4 py-3">
                      {r.method === "upi" ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-rp-blue">
                            {r.upiId}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(r.upiId)}
                            className="text-rp-muted hover:text-white"
                            title="Copy UPI ID"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-0.5 text-[11px]">
                          <p className="font-bold text-white">
                            {r.bankDetails?.holderName}
                          </p>
                          <p className="font-mono text-rp-blue">
                            A/C: {r.bankDetails?.accountNumber} · IFSC:{" "}
                            {r.bankDetails?.ifsc}
                          </p>
                        </div>
                      )}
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
                        {r.status === "pending" ? <Clock className="w-3 h-3" /> : null}
                        {r.status === "approved" ? "Paid" : r.status}
                      </span>
                      {r.payoutUtr ? (
                        <p className="text-[10px] font-mono text-rp-green mt-1">
                          UTR: {r.payoutUtr}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {r.status === "pending" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => {
                              setApproveTarget(r);
                              setPayoutUtr("");
                            }}
                            className="rp-btn-primary py-1.5 px-3 text-[11px]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark Paid
                          </button>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => {
                              setRejectTarget(r);
                              setRejectReason("");
                            }}
                            className="rounded-xl bg-rp-red/15 hover:bg-rp-red/25 border border-rp-red/40 px-2.5 py-1.5 text-[11px] font-bold text-rp-red inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject & Refund
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-rp-muted">
                          {r.reviewNote}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approve & Enter Payout UTR Modal */}
      {approveTarget ? (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleApprove}
            className="rp-card max-w-md w-full p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-white">
              Confirm Payout of {formatINR(approveTarget.amount)} to{" "}
              {approveTarget.username}
            </h3>
            <div className="rounded-xl bg-rp-bg border border-rp-border p-3 text-xs font-mono text-rp-blue">
              {approveTarget.method === "upi"
                ? `UPI: ${approveTarget.upiId}`
                : `${approveTarget.bankDetails?.holderName} | A/C: ${approveTarget.bankDetails?.accountNumber} | IFSC: ${approveTarget.bankDetails?.ifsc}`}
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Bank / UPI Payout UTR Number *
              </label>
              <input
                type="text"
                required
                minLength={8}
                maxLength={24}
                value={payoutUtr}
                onChange={(e) => setPayoutUtr(e.target.value.toUpperCase())}
                placeholder="Enter UTR after sending money"
                className="rp-input font-mono uppercase"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="rp-btn-ghost text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === approveTarget.id}
                className="rp-btn-primary text-xs"
              >
                {busyId === approveTarget.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : null}
                Confirm Paid
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Reject & Refund Modal */}
      {rejectTarget ? (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleReject}
            className="rp-card max-w-md w-full p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-white">
              Reject & Refund {formatINR(rejectTarget.amount)} to{" "}
              {rejectTarget.username}
            </h3>
            <p className="text-xs text-rp-muted">
              The locked withdrawal amount will be atomically refunded to the
              user&apos;s available wallet balance.
            </p>
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Mandatory Rejection Reason
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Invalid UPI ID / Bank transfer failed"
                className="rp-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rp-btn-ghost text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.id}
                className="rounded-xl bg-rp-red px-4 py-2 text-xs font-bold text-white"
              >
                Reject & Refund Balance
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
