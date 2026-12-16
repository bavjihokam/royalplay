import Link from "next/link";
import { Crown, Medal, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/Skeletons";
import { getLeaderboard } from "@/lib/queries";
import { formatCoins } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leaderboard" };

const PERIODS = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "all", label: "All-Time" },
];

export default async function LeaderboardPage({ searchParams }) {
  const sp = await searchParams;
  const period = PERIODS.some((p) => p.id === sp?.period) ? sp.period : "all";
  const rows = await getLeaderboard(period, 50);

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2.5">
            <Crown className="w-6 h-6 text-amber-400" />
            RoyalPlay Leaderboard
          </h1>
          <p className="text-sm text-rp-muted mt-1">
            Virtual entertainment scores & prediction accuracy rankings. No monetary prizes.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-rp-surface p-1 rounded-xl border border-rp-border self-start">
          {PERIODS.map((p) => (
            <Link
              key={p.id}
              href={`/leaderboard?period=${p.id}`}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                period === p.id
                  ? "bg-rp-green text-[#06140E]"
                  : "text-rp-muted hover:text-white"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No Leaderboard Rankings for This Period"
          description="Submit predictions on live or upcoming matches to appear on the RoyalPlay rankings."
          actionLabel="Explore Live Matches"
          actionHref="/live"
        />
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {rows.slice(0, 3).map((r) => (
              <div
                key={r.userId}
                className={`rp-card p-5 text-center space-y-2.5 ${
                  r.rank === 1
                    ? "border-amber-400/60 bg-gradient-to-b from-amber-500/10 to-rp-card"
                    : r.rank === 2
                    ? "border-slate-300/40"
                    : "border-orange-400/40"
                }`}
              >
                <div className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center font-black text-base bg-rp-bg border border-rp-border">
                  {r.rank === 1 ? (
                    <Crown className="w-5 h-5 text-amber-400" />
                  ) : (
                    <Medal
                      className={`w-5 h-5 ${
                        r.rank === 2 ? "text-slate-300" : "text-orange-400"
                      }`}
                    />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-rp-muted">
                    Rank #{r.rank}
                  </p>
                  <h2 className="text-lg font-extrabold text-white mt-0.5">
                    {r.username}
                  </h2>
                </div>
                <p className="text-xl font-black text-rp-green">
                  {formatCoins(r.entertainmentScore)}{" "}
                  <span className="text-xs font-semibold text-rp-muted">pts</span>
                </p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-rp-border text-xs">
                  <div>
                    <span className="text-rp-muted block text-[10px]">Won</span>
                    <span className="font-bold text-white">
                      {r.wonPredictions}/{r.totalPredictions}
                    </span>
                  </div>
                  <div>
                    <span className="text-rp-muted block text-[10px]">Accuracy</span>
                    <span className="font-bold text-rp-blue">{r.accuracy}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Full Ranking Table */}
          <div className="rp-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Predictor</th>
                    <th className="px-4 py-3 text-right">Predictions</th>
                    <th className="px-4 py-3 text-right">Won</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                    <th className="px-4 py-3 text-right">Virtual Rewards</th>
                    <th className="px-4 py-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rp-border">
                  {rows.map((r) => (
                    <tr key={r.userId} className="hover:bg-rp-cardHover/50">
                      <td className="px-4 py-3 font-extrabold text-white">
                        #{r.rank}
                      </td>
                      <td className="px-4 py-3 font-bold text-white">
                        {r.username}
                      </td>
                      <td className="px-4 py-3 text-right text-rp-muted">
                        {r.totalPredictions}
                      </td>
                      <td className="px-4 py-3 text-right text-rp-green font-semibold">
                        {r.wonPredictions}
                      </td>
                      <td className="px-4 py-3 text-right text-rp-blue font-semibold">
                        {r.accuracy}%
                      </td>
                      <td className="px-4 py-3 text-right text-white font-semibold">
                        {formatCoins(r.totalRewards)} VC
                      </td>
                      <td className="px-4 py-3 text-right font-black text-rp-green">
                        {formatCoins(r.entertainmentScore)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
