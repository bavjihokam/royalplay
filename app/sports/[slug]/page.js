import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MatchCard } from "@/components/matches/MatchCard";
import { EmptyState } from "@/components/ui/Skeletons";
import { SportIcon, sportAccentColor } from "@/components/ui/SportIcon";
import { getSportsWithCounts, getMatches } from "@/lib/queries";
import { MATCH_STATUS } from "@/models/collections";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const label = slug.charAt(0).toUpperCase() + slug.slice(1);
  return { title: `${label} Virtual Predictions` };
}

export default async function SportCategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const filterStatus = sp?.status || "active";

  const sports = await getSportsWithCounts();
  const currentSport = sports.find((s) => s.slug === slug);
  if (!currentSport) {
    notFound();
  }

  const statuses =
    filterStatus === "live"
      ? [MATCH_STATUS.LIVE]
      : filterStatus === "upcoming"
      ? [MATCH_STATUS.UPCOMING]
      : filterStatus === "completed"
      ? [MATCH_STATUS.COMPLETED, MATCH_STATUS.CANCELLED]
      : [MATCH_STATUS.LIVE, MATCH_STATUS.UPCOMING];

  const matchesRes = await getMatches({
    sportSlug: slug,
    statuses,
    limit: 36,
  });

  return (
    <AppShell>
      <div className="space-y-3">
        <Link
          href="/sports"
          className="inline-flex items-center gap-1.5 text-xs text-rp-muted hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Sports
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${sportAccentColor(
                currentSport.slug
              )}`}
            >
              <SportIcon slug={currentSport.slug} className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl font-black">{currentSport.name}</h1>
              <p className="text-xs text-rp-muted">
                {currentSport.liveCount} live · {currentSport.upcomingCount} upcoming
                virtual markets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-rp-surface p-1 rounded-xl border border-rp-border">
            {[
              { id: "active", label: "Live & Upcoming" },
              { id: "live", label: "Live" },
              { id: "upcoming", label: "Upcoming" },
              { id: "completed", label: "Results" },
            ].map((tab) => (
              <Link
                key={tab.id}
                href={`/sports/${slug}?status=${tab.id}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterStatus === tab.id
                    ? "bg-rp-green text-[#06140E]"
                    : "text-rp-muted hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {matchesRes.items.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title={`No ${filterStatus} ${currentSport.name} matches`}
          description="Check another tab or browse all sports on RoyalPlay."
          actionLabel="Explore All Sports"
          actionHref="/sports"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {matchesRes.items.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
