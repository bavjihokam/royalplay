import Link from "next/link";
import {
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  Award,
  Lock,
  ReceiptText,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { requireAuth } from "@/lib/auth";
import { getWalletSummary } from "@/lib/wallet";
import { getUserTransactions } from "@/lib/queries";
import { formatINR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "INR Wallet" };

const TX_LABELS = {
  deposit: "UPI Deposit",
  withdrawal_hold: "Withdrawal Locked",
  withdrawal_completed: "Withdrawal Paid",
  withdrawal_refund: "Withdrawal Refund",
  welcome_bonus: "Welcome Bonus",
  prediction_entry: "Prediction Stake",
  prediction_reward: "Prediction Payout",
  prediction_refund: "Match Refund",
  admin_adjustment: "Admin Adjustment",
};

export default async function WalletPage() {
  const user = await requireAuth("/login?next=/wallet");
  const [wallet, txRes] = await Promise.all([
    getWalletSummary(user.id),
    getUserTransactions(user.id, { page: 1, limit: 12 }),
  ]);

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2.5">
            <Wallet className="w-6 h-6 text-rp-green" />
            RoyalPlay INR Wallet
          </h1>
          <p className="text-sm text-rp-muted mt-1">
            Deposit via UPI (UTR verified) and withdraw directly to your UPI ID or bank account.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/deposit" className="rp-btn-primary">
            <ArrowDownToLine className="w-4 h-4" />
            Deposit (UPI)
          </Link>
          <Link href="/withdraw" className="rp-btn-blue">
            <ArrowUpFromLine className="w-4 h-4" />
            Withdraw
          </Link>
          <Link href="/transactions" className="rp-btn-ghost">
            <ReceiptText className="w-4 h-4" />
            Ledger
          </Link>
        </div>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="rp-card p-5 bg-gradient-to-br from-[#132920] to-rp-card border-rp-green/40 sm:col-span-2 xl:col-span-1">
          <p className="text-xs font-bold text-rp-green uppercase tracking-wider">
            Available Balance
          </p>
          <p className="text-3xl font-black text-white mt-2">
            {formatINR(wallet?.balance || 0)}
          </p>
          <p className="text-[11px] text-rp-muted mt-1.5">
            Ready for predictions or payout
          </p>
        </div>

        <div className="rp-card p-5">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            Pending Withdrawal
          </p>
          <p className="text-2xl font-black text-amber-400 mt-2">
            {formatINR(wallet?.lockedBalance || 0)}
          </p>
        </div>

        <div className="rp-card p-5">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <ArrowDownToLine className="w-3.5 h-3.5 text-rp-green" />
            Total Deposited
          </p>
          <p className="text-2xl font-black text-white mt-2">
            {formatINR(wallet?.totalDeposited || 0)}
          </p>
        </div>

        <div className="rp-card p-5">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <ArrowUpFromLine className="w-3.5 h-3.5 text-rp-blue" />
            Total Withdrawn
          </p>
          <p className="text-2xl font-black text-white mt-2">
            {formatINR(wallet?.totalWithdrawn || 0)}
          </p>
        </div>

        <div className="rp-card p-5">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-rp-green" />
            Total Winnings
          </p>
          <p className="text-2xl font-black text-rp-green mt-2">
            {formatINR(wallet?.totalRewards || 0)}
          </p>
        </div>
      </div>

      {/* Security & UPI Verification Notice */}
      <div className="rounded-2xl bg-rp-surface border border-rp-blue/30 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-rp-green shrink-0 mt-0.5" />
        <div className="text-xs text-rp-muted space-y-1">
          <p className="font-bold text-white">
            Atomic Server-Side INR Ledger & Manual UPI Verification
          </p>
          <p className="leading-relaxed">
            Every UPI deposit is verified by UTR reference before crediting. Withdrawal
            requests lock funds atomically to prevent double-spends and are released with
            a verified Payout UTR by administrators.
          </p>
        </div>
      </div>

      {/* Recent Ledger */}
      <section className="rp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-rp-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">
            Recent Immutable Ledger Activity
          </h2>
          <Link
            href="/transactions"
            className="text-xs font-semibold text-rp-blue hover:text-blue-300 inline-flex items-center gap-1"
          >
            View All ({txRes.total}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {txRes.items.map((tx) => (
                <tr key={tx.id} className="hover:bg-rp-cardHover/40">
                  <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                    {formatDateTime(tx.createdAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="rounded-lg bg-rp-bg border border-rp-border px-2 py-1 text-[11px] font-semibold text-white">
                      {TX_LABELS[tx.type] || tx.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-200 max-w-md truncate">
                    {tx.reason}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-extrabold whitespace-nowrap ${
                      tx.amount > 0
                        ? "text-rp-green"
                        : tx.amount < 0
                        ? "text-rp-red"
                        : "text-rp-blue"
                    }`}
                  >
                    {tx.amount > 0 ? "+" : ""}
                    {formatINR(tx.amount)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-white whitespace-nowrap">
                    {formatINR(tx.balanceAfter)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
