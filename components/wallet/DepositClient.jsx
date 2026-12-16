"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Copy,
  Check,
  Smartphone,
  Upload,
  Loader2,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowDownToLine,
  ShieldCheck,
} from "lucide-react";
import { submitDepositRequestAction } from "@/app/actions/payments";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatINR, formatDateTime } from "@/lib/utils";

const QUICK_DEPOSITS = [100, 500, 1000, 2000, 5000];

export function DepositClient({ settings, initialRequests = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();

  const [amount, setAmount] = useState(String(settings.minDeposit || 500));
  const [utr, setUtr] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [proofImage, setProofImage] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [requests, setRequests] = useState(initialRequests);

  const upiId = settings.upiId || "royalplay@upi";
  const payeeName = settings.upiMerchantName || "RoyalPlay Sports";
  const numAmount = Math.max(0, Number(amount) || 0);

  const upiUri = useMemo(() => {
    const params = new URLSearchParams({
      pa: upiId,
      pn: payeeName,
      cu: "INR",
      tn: "RoyalPlay Wallet Deposit",
    });
    if (numAmount > 0) params.set("am", String(numAmount));
    return `upi://pay?${params.toString()}`;
  }, [upiId, payeeName, numAmount]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: "#101318", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [upiUri]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      toast.success(`Copied UPI ID: ${upiId}`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`UPI ID: ${upiId}`);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300 * 1024) {
      toast.error("Screenshot must be smaller than 300KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setProofImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    const res = await submitDepositRequestAction({
      amount: numAmount,
      utr,
      paymentNote,
      proofImage,
    });
    setSubmitting(false);

    if (res.ok) {
      toast.success(res.message);
      setRequests((prev) => [res.request, ...prev]);
      setUtr("");
      setPaymentNote("");
      setProofImage("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step 1: Pay via UPI QR / ID */}
        <section className="rp-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase text-rp-green">
                Step 1 · Send UPI Payment
              </span>
              <h2 className="text-lg font-extrabold text-white mt-0.5">
                Scan QR or Pay via UPI App
              </h2>
            </div>
            <span className="rounded-xl bg-rp-green/15 border border-rp-green/40 px-3 py-1 text-xs font-extrabold text-rp-green">
              INR (₹)
            </span>
          </div>

          {/* QR Container */}
          <div className="rounded-2xl bg-rp-bg border border-rp-border p-5 flex flex-col items-center text-center space-y-3">
            <div className="w-52 h-52 rounded-2xl bg-white p-2.5 flex items-center justify-center shadow-lg">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="RoyalPlay UPI QR Code"
                  className="w-full h-full object-contain"
                />
              ) : (
                <Loader2 className="w-6 h-6 animate-spin text-rp-bg" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-white">{payeeName}</p>
              <p className="text-sm font-mono font-extrabold text-rp-green">
                {upiId}
              </p>
              {numAmount > 0 ? (
                <p className="text-xs text-rp-muted">
                  QR pre-filled with{" "}
                  <strong className="text-white">{formatINR(numAmount)}</strong>
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 w-full">
              <button
                type="button"
                onClick={handleCopyUpi}
                className="rp-btn-ghost text-xs flex-1 min-w-[130px]"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-rp-green" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied ? "Copied UPI ID" : "Copy UPI ID"}
              </button>
              <a
                href={upiUri}
                className="rp-btn-blue text-xs flex-1 min-w-[130px]"
              >
                <Smartphone className="w-4 h-4" />
                Open UPI App
              </a>
            </div>
          </div>

          <div className="rounded-xl bg-rp-surface border border-rp-border p-3.5 text-xs text-rp-muted leading-relaxed space-y-1">
            <p className="font-bold text-white">Deposit Instructions</p>
            <p>{settings.upiInstructions}</p>
            <p className="text-[11px] text-rp-blue pt-1">
              Limits: Min {formatINR(settings.minDeposit || 100)} · Max{" "}
              {formatINR(settings.maxDeposit || 100000)} per transfer.
            </p>
          </div>
        </section>

        {/* Step 2: Submit UTR Verification */}
        <form onSubmit={handleSubmit} className="rp-card p-5 sm:p-6 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase text-rp-blue">
              Step 2 · Submit UTR Reference
            </span>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Verify Your UPI Transfer
            </h2>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-rp-muted block">
              Deposit Amount (₹ INR)
            </label>
            <input
              type="number"
              min={settings.minDeposit || 100}
              max={settings.maxDeposit || 100000}
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rp-input text-lg font-black"
              placeholder="Enter amount in ₹"
            />
            <div className="grid grid-cols-5 gap-1.5">
              {QUICK_DEPOSITS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(String(v))}
                  className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                    Number(amount) === v
                      ? "bg-rp-green/20 border-rp-green text-rp-green"
                      : "bg-rp-bg border-rp-border text-rp-muted hover:text-white"
                  }`}
                >
                  ₹{v}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              12-Digit UTR / Transaction Reference Number *
            </label>
            <input
              type="text"
              required
              minLength={8}
              maxLength={24}
              value={utr}
              onChange={(e) => setUtr(e.target.value.toUpperCase())}
              placeholder="e.g. 435128940123"
              className="rp-input font-mono uppercase tracking-wider font-bold"
            />
            <p className="text-[11px] text-rp-muted">
              Found in Google Pay / PhonePe / Paytm transaction receipt. Duplicate
              UTRs are automatically rejected.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Sender UPI / Note (Optional)
            </label>
            <input
              type="text"
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              placeholder="e.g. Paid via PhonePe from my UPI"
              className="rp-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              Payment Screenshot Proof (Optional, max 300KB)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="text-xs text-rp-muted file:mr-3 file:rounded-lg file:border-0 file:bg-rp-surface file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            {proofImage ? (
              <img
                src={proofImage}
                alt="Payment proof preview"
                className="h-24 rounded-xl border border-rp-border object-contain bg-rp-bg p-1"
              />
            ) : null}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rp-btn-primary w-full py-3"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowDownToLine className="w-4 h-4" />
            )}
            Submit Deposit for Admin Approval ({formatINR(numAmount)})
          </button>

          <p className="text-[11px] text-rp-muted flex items-start gap-1.5">
            <ShieldCheck className="w-4 h-4 text-rp-green shrink-0 mt-0.5" />
            Once an administrator verifies your UTR against the UPI account, your
            wallet is credited instantly and logged in your immutable ledger.
          </p>
        </form>
      </div>

      {/* User Deposit History */}
      <section className="rp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-rp-border">
          <h2 className="text-sm font-bold text-white">
            Your UPI Deposit Requests ({requests.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">UTR Reference</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Admin Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-rp-muted">
                    No deposit requests submitted yet.
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id} className="hover:bg-rp-cardHover/40">
                    <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-rp-green whitespace-nowrap">
                      {formatINR(r.amount)}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-white">
                      {r.utr}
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
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-rp-muted">
                      {r.reviewNote || "Awaiting admin verification"}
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
