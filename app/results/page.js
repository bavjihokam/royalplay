import Link from "next/link";
import { CheckSquare } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MatchCard } from "@/components/matches/MatchCard";
import { EmptyState } from "@/components/ui/Skeletons";
import { getMatches, getSportsWithCounts } from "@/lib/queries";
import { MATCH_STATUS } from "@/models/collections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Match Results" };

export default async function ResultsPage({ searchParams }) {
  const sp = await searchParams;
  const sport = sp?.sport || "all";

  const [resultsRes, sports] = await Promise.all([
    getMatches({
      sportSlug: sport,
      statuses: [MATCH_STATUS.COMPLETED, MATCH_STATUS.CANCELLED],
      limit: 30,
    }),
    getSportsWithCounts(),
  ]);

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <CheckSquare className="w-6 h-6 text-rp-green" />
          Recent Match Results
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Final scores and settled virtual prediction market outcomes.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <Link
          href="/results"
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 ${
            sport === "all"
              ? "bg-rp-green text-[#06140E] border-rp-green"
              : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
          }`}
        >
          All Sports
        </Link>
        {sports.map((s) => (
          <Link
            key={s.slug}
            href={`/results?sport=${s.slug}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border shrink-0 ${
              sport === s.slug
                ? "bg-rp-blue text-white border-rp-blue"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {s.name}
          </Link>
        ))}
      </div>

      {resultsRes.items.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No Settled Results Yet"
          description="Completed and settled matches will appear here once finalized."
          actionLabel="Browse Live Matches"
          actionHref="/live"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {resultsRes.items.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
