"use client";

import Link from "next/link";
import { ChevronRight, CheckCircle2, Lock, Clock } from "lucide-react";
import {
  MatchStatusBadge,
  DataSourceBadge,
  TeamCrest,
} from "@/components/ui/Badges";
import { SportIcon, sportAccentColor } from "@/components/ui/SportIcon";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";

export function MatchCard({ match }) {
  const { openPredictionSlip } = useAppContext();

  const primaryMarket = match.markets?.[0] || null;
  const canPredict =
    (match.status === "live" || match.status === "upcoming") &&
    match.marketsOpen !== false &&
    primaryMarket?.status === "open";

  const showScore =
    match.status === "live" ||
    match.status === "paused" ||
    match.status === "completed";

  return (
    <article className="rp-card hover:border-rp-blue/50 transition-all duration-200 flex flex-col justify-between overflow-hidden">
      {/* Top Meta Bar */}
      <div className="px-4 py-2.5 bg-rp-surface/80 border-b border-rp-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center justify-center w-6 h-6 rounded-lg border shrink-0 ${sportAccentColor(
              match.sportSlug
            )}`}
          >
            <SportIcon slug={match.sportSlug} className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-white truncate">
              {match.leagueName || match.sportName}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-rp-muted">
              <Clock className="w-3 h-3 shrink-0" />
              <span className="truncate" suppressHydrationWarning>
                {match.status === "upcoming"
                  ? `${formatDateTime(match.startTime)} · ${formatRelativeTime(
                      match.startTime
                    )}`
                  : match.score?.period || formatDateTime(match.startTime)}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <DataSourceBadge source={match.dataSource} />
          <MatchStatusBadge
            status={match.status}
            clock={match.score?.clock || ""}
          />
        </div>
      </div>

      {/* Teams & Scoreboard */}
      <Link
        href={`/match/${match.id}`}
        className="px-4 py-3.5 space-y-2.5 hover:bg-rp-cardHover/40 transition block"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamCrest team={match.teamA} size="sm" />
            <span className="text-sm font-bold text-white truncate">
              {match.teamA?.name}
            </span>
          </div>
          <span
            className={`text-sm font-extrabold tabular-nums shrink-0 ${
              match.status === "live" ? "text-rp-green" : "text-white"
            }`}
          >
            {showScore ? match.score?.teamA ?? "0" : "—"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamCrest team={match.teamB} size="sm" />
            <span className="text-sm font-bold text-white truncate">
              {match.teamB?.name}
            </span>
          </div>
          <span
            className={`text-sm font-extrabold tabular-nums shrink-0 ${
              match.status === "live" ? "text-rp-green" : "text-white"
            }`}
          >
            {showScore ? match.score?.teamB ?? "0" : "—"}
          </span>
        </div>

        {match.score?.detail ? (
          <p className="text-[11px] text-rp-muted truncate pt-0.5">
            {match.score.detail}
          </p>
        ) : null}
      </Link>

      {/* Primary Prediction Market Options */}
      <div className="px-4 pb-3.5 space-y-2.5">
        {primaryMarket ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-rp-muted font-medium truncate">
                {primaryMarket.title}
              </span>
              {!canPredict ? (
                <span className="text-rp-muted inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  {primaryMarket.status}
                </span>
              ) : null}
            </div>
            <div
              className={`grid gap-1.5 ${
                primaryMarket.options?.length === 3
                  ? "grid-cols-3"
                  : "grid-cols-2"
              }`}
            >
              {(primaryMarket.options || []).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!canPredict}
                  onClick={() =>
                    openPredictionSlip({
                      matchId: match.id,
                      matchTitle: `${match.teamA?.name} vs ${match.teamB?.name}`,
                      marketId: primaryMarket.id,
                      marketTitle: primaryMarket.title,
                      optionId: opt.id,
                      optionLabel: opt.label,
                      multiplier: opt.multiplier,
                    })
                  }
                  className={`group rounded-xl border px-2.5 py-2 text-left transition flex flex-col justify-between min-h-[48px] ${
                    opt.isWinner
                      ? "bg-rp-green/15 border-rp-green/60 text-white"
                      : canPredict
                      ? "bg-rp-bg hover:bg-rp-blue/15 border-rp-border hover:border-rp-blue active:scale-[0.98]"
                      : "bg-rp-bg/60 border-rp-border/60 opacity-65 cursor-not-allowed"
                  }`}
                >
                  <span className="text-[10px] text-rp-muted group-hover:text-white truncate block w-full">
                    {opt.label}
                  </span>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span className="text-xs font-extrabold text-rp-green">
                      {Number(opt.multiplier).toFixed(2)}x
                    </span>
                    {opt.isWinner ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-rp-green shrink-0" />
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between pt-1 border-t border-rp-border/70">
          <span className="text-[11px] text-rp-muted">
            {match.marketCount || match.markets?.length || 0} Virtual Markets
          </span>
          <Link
            href={`/match/${match.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rp-blue hover:text-blue-300"
          >
            Match Center
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
