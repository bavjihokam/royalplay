import Link from "next/link";
import { Sparkles, Calculator, ShieldCheck, Ticket } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MatchCard } from "@/components/matches/MatchCard";
import { getMatches } from "@/lib/queries";
import { MATCH_STATUS } from "@/models/collections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sports Predictions Hub" };

export default async function PredictionsHubPage() {
  const matchesRes = await getMatches({
    statuses: [MATCH_STATUS.LIVE, MATCH_STATUS.UPCOMING],
    limit: 30,
  });

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-rp-green" />
            Sports Predictions Hub
          </h1>
          <p className="text-sm text-rp-muted mt-1">
            Browse all open live &amp; upcoming sports markets and place predictions from your INR wallet.
          </p>
        </div>
        <Link href="/my-predictions" className="rp-btn-blue shrink-0">
          <Ticket className="w-4 h-4" />
          My Predictions
        </Link>
      </div>

      {/* Payout Formula Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rp-card p-5 space-y-2">
          <h2 className="text-sm font-bold flex items-center gap-2 text-rp-green">
            <Calculator className="w-4 h-4" />
            Server-Authoritative Payout Formula
          </h2>
          <p className="text-xs text-rp-muted leading-relaxed">
            Every sports prediction is calculated and settled exclusively on our
            server using the locked market multiplier:
          </p>
          <div className="rounded-xl bg-rp-bg border border-rp-border p-3 font-mono text-xs space-y-1 text-slate-200">
            <p>Potential Payout = Stake (₹) × Locked Multiplier</p>
            <p>Net Profit = Potential Payout - Stake (₹)</p>
          </div>
        </div>
        <div className="rp-card p-5 space-y-2">
          <h2 className="text-sm font-bold flex items-center gap-2 text-rp-blue">
            <ShieldCheck className="w-4 h-4" />
            UPI INR Wallet &amp; Fair Play
          </h2>
          <p className="text-xs text-rp-muted leading-relaxed">
            18+ Only. Play responsibly. Deposits are verified via unique UPI UTR
            numbers and withdrawals lock funds atomically until paid by an
            administrator with a Payout UTR. All settlements are idempotent.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {matchesRes.items.map((match) => (
          <MatchCard key={match.id} match={match} />
        ))}
      </div>
    </AppShell>
  );
}
