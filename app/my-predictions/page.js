import Link from "next/link";
import { Ticket, Trophy, Clock, CheckCircle2, XCircle, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PredictionStatusBadge } from "@/components/ui/Badges";
import { EmptyState } from "@/components/ui/Skeletons";
import { requireAuth } from "@/lib/auth";
import { getUserPredictions, getUserPredictionStats } from "@/lib/queries";
import { formatINR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Predictions" };

export default async function MyPredictionsPage({ searchParams }) {
  const user = await requireAuth("/login?next=/my-predictions");
  const sp = await searchParams;
  const status = sp?.status || "all";
  const page = Number(sp?.page) || 1;

  const [stats, predictionsRes] = await Promise.all([
    getUserPredictionStats(user.id),
    getUserPredictions(user.id, { status, page, limit: 20 }),
  ]);

  const filters = [
    { id: "all", label: `All (${stats.totalPredictions})` },
    { id: "pending", label: `Pending (${stats.pendingPredictions})` },
    { id: "won", label: `Won (${stats.wonPredictions})` },
    { id: "lost", label: `Lost (${stats.lostPredictions})` },
    { id: "voided", label: `Voided (${stats.voidedPredictions})` },
  ];

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2.5">
            <Ticket className="w-6 h-6 text-rp-green" />
            My Virtual Predictions
          </h1>
          <p className="text-sm text-rp-muted mt-1">
            Track pending picks, settled outcomes, and virtual rewards.
          </p>
        </div>
        <Link href="/live" className="rp-btn-primary">
          Explore Open Markets
        </Link>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-rp-blue" /> Pending
          </p>
          <p className="text-2xl font-black mt-1">{stats.pendingPredictions}</p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-rp-green" /> Won
          </p>
          <p className="text-2xl font-black text-rp-green mt-1">
            {stats.wonPredictions}
          </p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-400" /> Accuracy
          </p>
          <p className="text-2xl font-black mt-1">{stats.accuracy}%</p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-rp-blue" /> Total Winnings
          </p>
          <p className="text-2xl font-black text-rp-green mt-1">
            {formatINR(stats.totalRewards)}
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filters.map((f) => (
          <Link
            key={f.id}
            href={f.id === "all" ? "/my-predictions" : `/my-predictions?status=${f.id}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 transition ${
              status === f.id
                ? "bg-rp-green text-[#06140E] border-rp-green"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {predictionsRes.items.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No Predictions in This Filter"
          description="Select any upcoming or live match to place a virtual prediction using your free coins."
          actionLabel="Browse Live Matches"
          actionHref="/live"
        />
      ) : (
        <div className="space-y-3">
          {predictionsRes.items.map((p) => (
            <div
              key={p.id}
              className="rp-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase text-rp-blue">
                    {p.sportName}
                  </span>
                  <span className="text-[11px] text-rp-muted">· {p.leagueName}</span>
                  <span className="text-[11px] text-rp-muted">
                    · {formatDateTime(p.createdAt)}
                  </span>
                </div>
                <Link
                  href={`/match/${p.matchId}`}
                  className="text-sm font-extrabold text-white hover:text-rp-green transition block"
                >
                  {p.matchTitle}
                </Link>
                <p className="text-xs text-rp-muted">
                  {p.marketTitle}:{" "}
                  <span className="text-white font-semibold">{p.optionLabel}</span>{" "}
                  <span className="text-rp-green font-bold">
                    ({Number(p.multiplier).toFixed(2)}x)
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 border-t sm:border-t-0 border-rp-border pt-3 sm:pt-0 shrink-0">
                <div className="text-left sm:text-right text-xs">
                  <p className="text-rp-muted">
                    Stake:{" "}
                    <span className="text-white font-bold">
                      {formatINR(p.points)}
                    </span>
                  </p>
                  <p className="text-rp-muted mt-0.5">
                    {p.status === "won"
                      ? "Credited: "
                      : p.status === "voided"
                      ? "Refunded: "
                      : "Potential: "}
                    <span
                      className={`font-extrabold ${
                        p.status === "lost" ? "text-rp-red" : "text-rp-green"
                      }`}
                    >
                      {p.status === "lost"
                        ? `-${formatINR(p.points)}`
                        : p.status === "voided"
                        ? formatINR(p.points)
                        : formatINR(p.potentialReward)}
                    </span>
                  </p>
                </div>
                <PredictionStatusBadge status={p.status} />
              </div>
            </div>
          ))}

          {predictionsRes.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-2 pt-2">
              {Array.from({ length: predictionsRes.totalPages }, (_, i) => i + 1).map(
                (pg) => (
                  <Link
                    key={pg}
                    href={`/my-predictions?status=${status}&page=${pg}`}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold border ${
                      pg === predictionsRes.page
                        ? "bg-rp-green text-[#06140E] border-rp-green"
                        : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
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
