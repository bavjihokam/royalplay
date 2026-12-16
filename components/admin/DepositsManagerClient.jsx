"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  X,
  Clock,
} from "lucide-react";
import { adminReviewDepositAction } from "@/app/actions/payments";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatINR, formatDateTime } from "@/lib/utils";

export function DepositsManagerClient({ requests = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();

  const [busyId, setBusyId] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [proofModal, setProofModal] = useState(null);

  const handleApprove = async (req) => {
    setBusyId(req.id);
    const res = await adminReviewDepositAction({
      requestId: req.id,
      decision: "approved",
      reviewNote: `UPI UTR ${req.utr} verified and credited`,
    });
    setBusyId("");
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    const res = await adminReviewDepositAction({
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
                <th className="px-4 py-3">UTR & Note</th>
                <th className="px-4 py-3">Proof</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-rp-muted">
                    No UPI deposit requests found in this filter.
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
                    <td className="px-4 py-3 font-black text-rp-green text-sm whitespace-nowrap">
                      {formatINR(r.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-white">{r.utr}</p>
                      {r.paymentNote ? (
                        <p className="text-[11px] text-rp-muted">{r.paymentNote}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {r.proofImage ? (
                        <button
                          type="button"
                          onClick={() => setProofModal(r)}
                          className="rp-btn-ghost py-1 px-2.5 text-[11px]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      ) : (
                        <span className="text-rp-muted">—</span>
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
                        {r.status}
                      </span>
                      {r.reviewedByUsername ? (
                        <p className="text-[10px] text-rp-muted mt-1">
                          by {r.reviewedByUsername}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {r.status === "pending" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleApprove(r)}
                            className="rp-btn-primary py-1.5 px-3 text-[11px]"
                          >
                            {busyId === r.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Approve & Credit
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
                            Reject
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

      {/* Reject Reason Modal */}
      {rejectTarget ? (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleReject}
            className="rp-card max-w-md w-full p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-white">
              Reject Deposit ({formatINR(rejectTarget.amount)} · UTR{" "}
              {rejectTarget.utr})
            </h3>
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
                placeholder="e.g. UTR not found in bank statement / amount mismatch"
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
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Screenshot Proof Lightbox */}
      {proofModal ? (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setProofModal(null)}
        >
          <div
            className="rp-card max-w-lg w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">
                Payment Proof · {proofModal.username} ({formatINR(proofModal.amount)})
              </p>
              <button
                type="button"
                onClick={() => setProofModal(null)}
                className="text-rp-muted hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={proofModal.proofImage}
              alt="UPI screenshot proof"
              className="w-full max-h-[70vh] object-contain rounded-xl bg-rp-bg"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
