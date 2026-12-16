import Link from "next/link";
import { Trophy, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MatchCard } from "@/components/matches/MatchCard";
import { SportIcon, sportAccentColor } from "@/components/ui/SportIcon";
import { getSportsWithCounts, getMatches } from "@/lib/queries";
import { MATCH_STATUS } from "@/models/collections";

export const dynamic = "force-dynamic";
export const metadata = { title: "All Sports" };

export default async function SportsPage() {
  const [sports, activeMatches] = await Promise.all([
    getSportsWithCounts(),
    getMatches({ statuses: [MATCH_STATUS.LIVE, MATCH_STATUS.UPCOMING], limit: 24 }),
  ]);

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Trophy className="w-6 h-6 text-rp-green" />
          Sports Directory
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Select a sport category to explore dedicated virtual prediction markets.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {sports.map((sport) => (
          <Link
            key={sport.slug}
            href={`/sports/${sport.slug}`}
            className="rp-card p-4 hover:border-rp-green/50 transition space-y-3"
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${sportAccentColor(
                  sport.slug
                )}`}
              >
                <SportIcon slug={sport.slug} className="w-5 h-5" />
              </span>
              <ChevronRight className="w-4 h-4 text-rp-muted" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">{sport.name}</h2>
              <p className="text-xs text-rp-muted mt-0.5">
                {sport.liveCount} live · {sport.upcomingCount} upcoming
              </p>
            </div>
          </Link>
        ))}
      </div>

      <section className="space-y-4 pt-2">
        <h2 className="text-lg font-extrabold">Active Matches Across Sports</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeMatches.items.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      </section>
    </AppShell>
  );
}
