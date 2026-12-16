import Link from "next/link";
import { CalendarRange, Plus, Sliders, CheckCircle2 } from "lucide-react";
import { getMatches } from "@/lib/queries";
import { MatchStatusBadge, DataSourceBadge } from "@/components/ui/Badges";
import { SportsApiSyncButton } from "@/components/admin/SportsApiSyncButton";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Matches" };

export default async function AdminMatchesPage({ searchParams }) {
  const sp = await searchParams;
  const status = sp?.status || "all";

  const matchesRes = await getMatches({
    status: status === "all" ? null : status,
    limit: 60,
    onlyPrimaryMarket: false,
  });

  const tabs = ["all", "live", "upcoming", "paused", "completed", "cancelled"];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2.5">
            <CalendarRange className="w-6 h-6 text-rp-blue" />
            Match Management ({matchesRes.total})
          </h1>
          <p className="text-sm text-rp-muted mt-1">
            Create fixtures, control live scores, toggle prediction markets, and settle results.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SportsApiSyncButton className="rp-btn-blue text-xs" />
          <Link href="/admin/matches/create" className="rp-btn-primary text-xs">
            <Plus className="w-4 h-4" />
            Create Match
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => (
          <Link
            key={t}
            href={t === "all" ? "/admin/matches" : `/admin/matches?status=${t}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase border shrink-0 ${
              status === t
                ? "bg-rp-blue text-white border-rp-blue"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {t}
          </Link>
        ))}
      </div>

      <div className="rp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3">Sport / Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {matchesRes.items.map((m) => (
                <tr key={m.id} className="hover:bg-rp-cardHover/40">
                  <td className="px-4 py-3">
                    <p className="font-bold text-white">
                      {m.teamA?.name} vs {m.teamB?.name}
                    </p>
                    <p className="text-[11px] text-rp-muted">
                      {m.leagueName} · {m.markets?.length || 0} markets
                    </p>
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    <p className="font-semibold text-white">{m.sportName}</p>
                    <DataSourceBadge source={m.dataSource} />
                  </td>
                  <td className="px-4 py-3">
                    <MatchStatusBadge status={m.status} clock={m.score?.clock} />
                  </td>
                  <td className="px-4 py-3 font-extrabold text-rp-green tabular-nums">
                    {m.score?.teamA} - {m.score?.teamB}
                  </td>
                  <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                    {formatDateTime(m.startTime)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href={`/admin/matches/${m.id}`}
                        className="rp-btn-blue py-1.5 px-3 text-[11px]"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        Live Console
                      </Link>
                      <Link
                        href={`/admin/results?matchId=${m.id}`}
                        className="rp-btn-ghost py-1.5 px-3 text-[11px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-rp-green" />
                        Settle
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
