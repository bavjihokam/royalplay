import Link from "next/link";
import { ReceiptText, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/Skeletons";
import { requireAuth } from "@/lib/auth";
import { getUserTransactions } from "@/lib/queries";
import { formatINR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "INR Transactions" };

const TYPES = [
  { id: "all", label: "All Entries" },
  { id: "deposit", label: "UPI Deposit" },
  { id: "withdrawal_hold", label: "Withdrawal Hold" },
  { id: "withdrawal_completed", label: "Withdrawal Paid" },
  { id: "withdrawal_refund", label: "Withdrawal Refund" },
  { id: "prediction_entry", label: "Prediction Stake" },
  { id: "prediction_reward", label: "Prediction Payout" },
  { id: "prediction_refund", label: "Match Refund" },
  { id: "welcome_bonus", label: "Welcome Bonus" },
  { id: "admin_adjustment", label: "Admin Adjustment" },
];

export default async function TransactionsPage({ searchParams }) {
  const user = await requireAuth("/login?next=/transactions");
  const sp = await searchParams;
  const type = sp?.type || "all";
  const page = Number(sp?.page) || 1;

  const txRes = await getUserTransactions(user.id, { type, page, limit: 25 });

  return (
    <AppShell>
      <div className="space-y-2">
        <Link
          href="/wallet"
          className="inline-flex items-center gap-1.5 text-xs text-rp-muted hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Virtual Wallet
        </Link>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <ReceiptText className="w-6 h-6 text-rp-blue" />
          Immutable Transaction Ledger
        </h1>
        <p className="text-sm text-rp-muted">
          Complete history of all virtual coin credits, entries, rewards, refunds, and adjustments.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {TYPES.map((t) => (
          <Link
            key={t.id}
            href={t.id === "all" ? "/transactions" : `/transactions?type=${t.id}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 ${
              type === t.id
                ? "bg-rp-green text-[#06140E] border-rp-green"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {txRes.items.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No Ledger Transactions Found"
          description="Virtual coin movements matching this filter will appear here."
          actionLabel="Go to Wallet"
          actionHref="/wallet"
        />
      ) : (
        <div className="rp-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Reason / Reference</th>
                  <th className="px-4 py-3 text-right">Before</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rp-border">
                {txRes.items.map((tx) => (
                  <tr key={tx.id} className="hover:bg-rp-cardHover/40">
                    <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded-lg bg-rp-bg border border-rp-border px-2 py-1 text-[11px] font-semibold">
                        {TYPES.find((t) => t.id === tx.type)?.label || tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-200 max-w-md">
                      {tx.reason}
                    </td>
                    <td className="px-4 py-3 text-right text-rp-muted whitespace-nowrap">
                      {formatINR(tx.balanceBefore)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-extrabold whitespace-nowrap ${
                        tx.amount >= 0 ? "text-rp-green" : "text-rp-red"
                      }`}
                    >
                      {tx.amount > 0 ? "+" : ""}
                      {formatINR(tx.amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-white whitespace-nowrap">
                      {formatINR(tx.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {txRes.totalPages > 1 ? (
            <div className="p-4 border-t border-rp-border flex items-center justify-center gap-2">
              {Array.from({ length: txRes.totalPages }, (_, i) => i + 1).map(
                (pg) => (
                  <Link
                    key={pg}
                    href={`/transactions?type=${type}&page=${pg}`}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold border ${
                      pg === txRes.page
                        ? "bg-rp-green text-[#06140E] border-rp-green"
                        : "bg-rp-surface text-rp-muted border-rp-border"
                    }`}
                  >
                    {pg}
                  </Link>
                )
              )}
            </div>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
