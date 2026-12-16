import Link from "next/link";
import { CalendarClock, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MatchCard } from "@/components/matches/MatchCard";
import { EmptyState } from "@/components/ui/Skeletons";
import { getMatches, getSportsWithCounts } from "@/lib/queries";
import { MATCH_STATUS } from "@/models/collections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Upcoming Matches" };

export default async function UpcomingPage({ searchParams }) {
  const sp = await searchParams;
  const sport = sp?.sport || "all";
  const q = sp?.q || "";

  const [upcomingRes, sports] = await Promise.all([
    getMatches({
      sportSlug: sport,
      status: MATCH_STATUS.UPCOMING,
      search: q,
      limit: 40,
    }),
    getSportsWithCounts(),
  ]);

  return (
    <AppShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2.5">
            <CalendarClock className="w-6 h-6 text-rp-blue" />
            Upcoming Matches
          </h1>
          <p className="text-sm text-rp-muted mt-1">
            Lock in your pre-match virtual predictions before kickoff.
          </p>
        </div>

        <form method="GET" className="flex items-center gap-2 w-full md:w-auto">
          {sport !== "all" ? <input type="hidden" name="sport" value={sport} /> : null}
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-rp-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Search teams or league..."
              className="rp-input pl-9"
            />
          </div>
          <button type="submit" className="rp-btn-blue shrink-0">
            Search
          </button>
        </form>
      </div>

      {/* Sport Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <Link
          href="/upcoming"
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
            href={`/upcoming?sport=${s.slug}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border shrink-0 ${
              sport === s.slug
                ? "bg-rp-blue text-white border-rp-blue"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {s.name} ({s.upcomingCount || 0})
          </Link>
        ))}
      </div>

      {upcomingRes.items.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No Upcoming Matches Found"
          description="Try clearing your search filter or check live matches currently in play."
          actionLabel="Explore Live Arena"
          actionHref="/live"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {upcomingRes.items.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
