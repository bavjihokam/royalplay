import Link from "next/link";
import {
  Flame,
  Radio,
  CalendarClock,
  Trophy,
  CheckCircle2,
  Megaphone,
  ChevronRight,
  Crown,
  Sparkles,
  Coins,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MatchCard } from "@/components/matches/MatchCard";
import { SportIcon, sportAccentColor } from "@/components/ui/SportIcon";
import {
  getSportsWithCounts,
  getMatches,
  getLeaderboard,
  getActiveAnnouncements,
} from "@/lib/queries";
import { MATCH_STATUS } from "@/models/collections";
import { formatCoins, formatINR, formatDateTime } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth";
import { syncLiveSportsToMongo } from "@/services/sports-api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Keep Vercel serverless fresh with throttled non-blocking Sports API sync
  syncLiveSportsToMongo({ force: false }).catch(() => {});
  const [
    user,
    sports,
    featuredRes,
    liveRes,
    upcomingRes,
    resultsRes,
    topPredictors,
    announcements,
  ] = await Promise.all([
    getCurrentUser(),
    getSportsWithCounts(),
    getMatches({ featured: true, statuses: [MATCH_STATUS.LIVE, MATCH_STATUS.UPCOMING], limit: 6 }),
    getMatches({ status: MATCH_STATUS.LIVE, limit: 6 }),
    getMatches({ status: MATCH_STATUS.UPCOMING, limit: 6 }),
    getMatches({ status: MATCH_STATUS.COMPLETED, limit: 4 }),
    getLeaderboard("all", 5),
    getActiveAnnouncements(4),
  ]);

  return (
    <AppShell>
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-rp-border bg-gradient-to-br from-[#162235] via-[#191F29] to-[#112A21] p-5 sm:p-8 shadow-rp-card">
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-rp-green/15 border border-rp-green/40 px-3 py-1 text-xs font-bold text-rp-green">
              <Sparkles className="w-3.5 h-3.5" />
              Live Sports API Feed · Instant UPI INR Wallet
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight text-white">
              Predict Live Sports with{" "}
              <span className="text-rp-green">Real-Time Fixtures</span> &{" "}
              <span className="text-rp-blue">UPI INR Wallet</span>
            </h1>
            <p className="text-sm text-rp-muted leading-relaxed">
              Live & upcoming Cricket, Football, Basketball, Tennis, and Hockey
              fixtures synced from public sports feeds with fast UPI deposits,
              UTR verification, and admin-verified payouts.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/live" className="rp-btn-primary">
                <Radio className="w-4 h-4" />
                Live Markets ({liveRes.total})
              </Link>
              {user ? (
                <Link href="/deposit" className="rp-btn-blue">
                  <Coins className="w-4 h-4" />
                  Deposit UPI · {formatINR(user.walletBalance)}
                </Link>
              ) : (
                <Link href="/register" className="rp-btn-blue">
                  Create Account &amp; Start
                </Link>
              )}
              <Link href="/leaderboard" className="rp-btn-ghost">
                <Crown className="w-4 h-4 text-amber-400" />
                Top Predictors
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 w-full lg:w-auto shrink-0">
            <div className="rounded-2xl bg-rp-bg/80 border border-rp-border p-3.5 text-center">
              <p className="text-xl sm:text-2xl font-black text-rp-green">
                {liveRes.total}
              </p>
              <p className="text-[11px] text-rp-muted font-medium">Live Now</p>
            </div>
            <div className="rounded-2xl bg-rp-bg/80 border border-rp-border p-3.5 text-center">
              <p className="text-xl sm:text-2xl font-black text-rp-blue">
                {upcomingRes.total}
              </p>
              <p className="text-[11px] text-rp-muted font-medium">Upcoming</p>
            </div>
            <div className="rounded-2xl bg-rp-bg/80 border border-rp-border p-3.5 text-center">
              <p className="text-xl sm:text-2xl font-black text-white">
                {sports.length}
              </p>
              <p className="text-[11px] text-rp-muted font-medium">Sports</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sports Quick Navigation Ribbon */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-rp-muted">
            Sports Categories
          </h2>
          <Link
            href="/sports"
            className="text-xs font-semibold text-rp-blue hover:text-blue-300 inline-flex items-center gap-1"
          >
            All Sports <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {sports.map((sport) => (
            <Link
              key={sport.slug}
              href={`/sports/${sport.slug}`}
              className="rp-card px-3.5 py-2.5 flex items-center gap-2.5 hover:border-rp-green/50 transition shrink-0"
            >
              <span
                className={`w-8 h-8 rounded-xl border flex items-center justify-center ${sportAccentColor(
                  sport.slug
                )}`}
              >
                <SportIcon slug={sport.slug} className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-white">{sport.name}</p>
                <p className="text-[10px] text-rp-muted">
                  {sport.liveCount > 0 ? (
                    <span className="text-rp-green font-semibold">
                      {sport.liveCount} Live
                    </span>
                  ) : (
                    `${sport.upcomingCount || 0} Upcoming`
                  )}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 1. Featured Matches */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-extrabold">Featured Matches</h2>
          </div>
          <Link
            href="/predictions"
            className="text-xs font-semibold text-rp-blue hover:text-blue-300 inline-flex items-center gap-1"
          >
            All Markets <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {featuredRes.items.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      </section>

      {/* 2. Live Matches */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rp-green animate-pulse" />
            <h2 className="text-lg font-extrabold">Live Matches</h2>
          </div>
          <Link
            href="/live"
            className="text-xs font-semibold text-rp-green hover:underline inline-flex items-center gap-1"
          >
            Live Arena ({liveRes.total}) <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {liveRes.items.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      </section>

      {/* 3. Upcoming Matches */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-rp-blue" />
            <h2 className="text-lg font-extrabold">Upcoming Matches</h2>
          </div>
          <Link
            href="/upcoming"
            className="text-xs font-semibold text-rp-blue hover:text-blue-300 inline-flex items-center gap-1"
          >
            Full Schedule <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {upcomingRes.items.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      </section>

      {/* 4. Popular Sports Grid */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-rp-green" />
          <h2 className="text-lg font-extrabold">Popular Sports</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {sports.slice(0, 8).map((sport) => (
            <Link
              key={sport.slug}
              href={`/sports/${sport.slug}`}
              className="rp-card p-4 hover:border-rp-blue/50 transition flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${sportAccentColor(
                    sport.slug
                  )}`}
                >
                  <SportIcon slug={sport.slug} className="w-5 h-5" />
                </span>
                {sport.liveCount > 0 ? (
                  <span className="rounded-full bg-rp-green/15 border border-rp-green/40 px-2 py-0.5 text-[10px] font-bold text-rp-green">
                    {sport.liveCount} LIVE
                  </span>
                ) : null}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{sport.name}</h3>
                <p className="text-xs text-rp-muted">
                  {sport.totalActive} open fixtures
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5, 6, 7: Recent Results + Top Predictors + Latest Announcements */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* 5. Recent Results */}
        <section className="rp-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-rp-green" />
              Recent Results
            </h2>
            <Link href="/results" className="text-xs text-rp-blue font-semibold">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {resultsRes.items.length === 0 ? (
              <p className="text-xs text-rp-muted">No completed matches yet.</p>
            ) : (
              resultsRes.items.map((m) => (
                <Link
                  key={m.id}
                  href={`/match/${m.id}`}
                  className="block rounded-xl bg-rp-bg border border-rp-border hover:border-rp-blue/50 p-3 transition"
                >
                  <div className="flex items-center justify-between text-[11px] text-rp-muted mb-1">
                    <span>{m.leagueName}</span>
                    <span className="uppercase font-semibold">{m.sportName}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{m.teamA?.name}</span>
                    <span className="text-rp-green">{m.score?.teamA}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold mt-0.5">
                    <span>{m.teamB?.name}</span>
                    <span className="text-white">{m.score?.teamB}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        {/* 6. Top Predictors */}
        <section className="rp-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-400" />
              Top Predictors
            </h2>
            <Link href="/leaderboard" className="text-xs text-rp-blue font-semibold">
              Full Ranking
            </Link>
          </div>
          <div className="space-y-2.5">
            {topPredictors.length === 0 ? (
              <p className="text-xs text-rp-muted">
                Submit predictions to claim the #1 virtual rank.
              </p>
            ) : (
              topPredictors.map((row) => (
                <div
                  key={row.userId}
                  className="rounded-xl bg-rp-bg border border-rp-border px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                        row.rank === 1
                          ? "bg-amber-400 text-[#101318]"
                          : row.rank === 2
                          ? "bg-slate-300 text-[#101318]"
                          : row.rank === 3
                          ? "bg-orange-400 text-[#101318]"
                          : "bg-rp-surface text-rp-muted"
                      }`}
                    >
                      {row.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {row.username}
                      </p>
                      <p className="text-[10px] text-rp-muted">
                        {row.wonPredictions} wins · {row.accuracy}% acc
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-rp-green shrink-0">
                    {formatCoins(row.entertainmentScore)} pts
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 7. Latest Announcements */}
        <section className="rp-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-rp-blue" />
              Latest Announcements
            </h2>
            <Link href="/notifications" className="text-xs text-rp-blue font-semibold">
              Inbox
            </Link>
          </div>
          <div className="space-y-2.5">
            {announcements.length === 0 ? (
              <p className="text-xs text-rp-muted">No active announcements.</p>
            ) : (
              announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-rp-bg border border-rp-border p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-white">{a.title}</p>
                    <span className="text-[10px] text-rp-muted shrink-0">
                      {formatDateTime(a.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-rp-muted leading-relaxed">
                    {a.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
