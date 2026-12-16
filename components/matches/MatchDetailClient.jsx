"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import {
  Clock,
  MapPin,
  BarChart3,
  Lock,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  Sparkles,
  Wifi,
  ShieldCheck,
} from "lucide-react";
import {
  MatchStatusBadge,
  DataSourceBadge,
  TeamCrest,
  PredictionStatusBadge,
} from "@/components/ui/Badges";
import { SportIcon } from "@/components/ui/SportIcon";
import { useAppContext } from "@/components/ui/ToastProvider";
import { useRealtime } from "@/hooks/useRealtime";
import { formatDateTime, formatINR } from "@/lib/utils";

export function MatchDetailClient({ initialMatch, userPredictions = [] }) {
  const [match, setMatch] = useState(initialMatch);
  const [syncing, setSyncing] = useState(false);
  const { openPredictionSlip } = useAppContext();

  const fetchLatest = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch(`/api/live?matchId=${encodeURIComponent(match.id)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.match) setMatch(data.match);
      }
    } finally {
      setSyncing(false);
    }
  }, [match.id]);

  const { transport } = useRealtime({
    matchId: match.id,
    onMatchUpdate: (payload) => {
      if (payload?.id === match.id) {
        setMatch(payload);
      } else if (payload?.matchId === match.id) {
        setMatch((prev) => ({
          ...prev,
          score: payload.score || prev.score,
          stats: payload.stats || prev.stats,
          status: payload.status || prev.status,
          marketsOpen:
            typeof payload.marketsOpen === "boolean"
              ? payload.marketsOpen
              : prev.marketsOpen,
          lastUpdatedAt: payload.lastUpdatedAt || new Date().toISOString(),
        }));
      }
    },
    onMarketUpdate: () => {
      fetchLatest();
    },
  });

  const statEntries = Object.entries(match.stats || {});
  const matchAllowsPrediction =
    (match.status === "live" || match.status === "upcoming") &&
    match.marketsOpen !== false;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-rp-muted">
          <Link
            href={`/sports/${match.sportSlug}`}
            className="inline-flex items-center gap-1 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {match.sportName}
          </Link>
          <span>/</span>
          <span className="text-white font-medium">{match.leagueName}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] text-rp-muted bg-rp-surface border border-rp-border rounded-lg px-2.5 py-1">
            <Wifi className="w-3 h-3 text-rp-green" />
            {transport === "socket.io" ? "Live Connected" : "Auto Sync"}
          </span>
          <button
            type="button"
            onClick={fetchLatest}
            disabled={syncing}
            className="rp-btn-ghost py-1.5 px-3 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Hero Scoreboard */}
      <section className="rp-card overflow-hidden">
        <div className="bg-gradient-to-r from-[#16202F] via-[#1B273A] to-[#132620] p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-rp-bg/80 border border-rp-border px-2.5 py-1 text-xs font-semibold text-white">
                <SportIcon slug={match.sportSlug} className="w-3.5 h-3.5 text-rp-green" />
                {match.sportName} · {match.leagueName}
              </span>
              <DataSourceBadge source={match.dataSource} />
            </div>
            <MatchStatusBadge status={match.status} clock={match.score?.clock} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 py-2">
            {/* Team A */}
            <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 text-center">
              <div className="flex sm:flex-col items-center gap-3">
                <TeamCrest team={match.teamA} size="lg" />
                <div className="text-left sm:text-center">
                  <h1 className="text-base sm:text-lg font-extrabold text-white">
                    {match.teamA?.name}
                  </h1>
                  <p className="text-xs text-rp-muted">{match.teamA?.shortName}</p>
                </div>
              </div>
              <span className="sm:hidden text-xl font-black text-rp-green tabular-nums">
                {match.score?.teamA ?? "0"}
              </span>
            </div>

            {/* Center Scoreboard */}
            <div className="hidden sm:flex flex-col items-center justify-center text-center space-y-1.5">
              {match.status === "upcoming" ? (
                <>
                  <span className="text-xs uppercase tracking-widest text-rp-muted font-bold">
                    Scheduled Kickoff
                  </span>
                  <span className="text-xl font-black text-white">
                    {formatDateTime(match.startTime)}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-xs font-semibold text-rp-blue uppercase tracking-wider">
                    {match.score?.period || match.status}
                  </span>
                  <div className="flex items-center gap-3 text-2xl lg:text-3xl font-black tabular-nums">
                    <span className="text-white">{match.score?.teamA ?? "0"}</span>
                    <span className="text-rp-muted text-lg">:</span>
                    <span className="text-white">{match.score?.teamB ?? "0"}</span>
                  </div>
                </>
              )}
              {match.score?.detail ? (
                <p className="text-xs text-rp-green font-medium max-w-xs">
                  {match.score.detail}
                </p>
              ) : null}
            </div>

            {/* Team B */}
            <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 text-center">
              <div className="flex sm:flex-col items-center gap-3">
                <TeamCrest team={match.teamB} size="lg" />
                <div className="text-left sm:text-center">
                  <h2 className="text-base sm:text-lg font-extrabold text-white">
                    {match.teamB?.name}
                  </h2>
                  <p className="text-xs text-rp-muted">{match.teamB?.shortName}</p>
                </div>
              </div>
              <span className="sm:hidden text-xl font-black text-rp-green tabular-nums">
                {match.score?.teamB ?? "0"}
              </span>
            </div>
          </div>

          {match.score?.detail ? (
            <p className="sm:hidden text-xs text-rp-green text-center font-medium">
              {match.score.detail}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs text-rp-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              {match.venue || "RoyalPlay Virtual Arena"}
            </span>
            <span className="inline-flex items-center gap-1.5" suppressHydrationWarning>
              <Clock className="w-3.5 h-3.5" />
              Last updated: {formatDateTime(match.lastUpdatedAt)}
            </span>
          </div>
        </div>

        {/* Live Statistics Strip */}
        {statEntries.length > 0 ? (
          <div className="p-4 sm:p-5 bg-rp-surface border-t border-rp-border">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-rp-blue" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-rp-muted">
                Current Match Telemetry & Stats
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {statEntries.map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl bg-rp-bg border border-rp-border px-3 py-2.5"
                >
                  <p className="text-[11px] text-rp-muted">{k}</p>
                  <p className="text-sm font-bold text-white mt-0.5">{v}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Prediction Markets */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-rp-green" />
            <h2 className="text-lg font-extrabold">
              Virtual Prediction Markets ({match.markets?.length || 0})
            </h2>
          </div>
          <span className="text-xs text-rp-muted flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-rp-blue" />
            Tap any simulation multiplier to open prediction slip
          </span>
        </div>

        {!matchAllowsPrediction ? (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-200 flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              Prediction markets are currently closed for this match (status:{" "}
              <strong>{match.status}</strong>).
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(match.markets || []).map((market) => {
            const open = matchAllowsPrediction && market.status === "open";
            return (
              <div key={market.id} className="rp-card p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">{market.title}</h3>
                    <p className="text-[11px] text-rp-muted capitalize">
                      {String(market.marketType || "market").replace(/_/g, " ")}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      open
                        ? "bg-rp-green/15 border-rp-green/40 text-rp-green"
                        : market.status === "settled"
                        ? "bg-rp-blue/15 border-rp-blue/40 text-rp-blue"
                        : "bg-rp-surface border-rp-border text-rp-muted"
                    }`}
                  >
                    {open ? "Open" : market.status}
                  </span>
                </div>

                <div
                  className={`grid gap-2 ${
                    market.options?.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"
                  }`}
                >
                  {(market.options || []).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!open}
                      onClick={() =>
                        openPredictionSlip({
                          matchId: match.id,
                          matchTitle: `${match.teamA?.name} vs ${match.teamB?.name}`,
                          marketId: market.id,
                          marketTitle: market.title,
                          optionId: opt.id,
                          optionLabel: opt.label,
                          multiplier: opt.multiplier,
                        })
                      }
                      className={`rounded-xl border px-3.5 py-3 text-left transition flex items-center justify-between gap-2 min-h-[52px] ${
                        opt.isWinner
                          ? "bg-rp-green/15 border-rp-green text-white"
                          : open
                          ? "bg-rp-bg hover:bg-rp-blue/15 border-rp-border hover:border-rp-blue active:scale-[0.98]"
                          : "bg-rp-bg/50 border-rp-border/60 opacity-65 cursor-not-allowed"
                      }`}
                    >
                      <span className="text-xs font-semibold text-white">
                        {opt.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-extrabold text-rp-green shrink-0">
                        {Number(opt.multiplier).toFixed(2)}x
                        {opt.isWinner ? (
                          <CheckCircle2 className="w-4 h-4 text-rp-green" />
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* User's Predictions on This Match */}
      {userPredictions.length > 0 ? (
        <section className="rp-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">
            Your Virtual Predictions on This Match ({userPredictions.length})
          </h3>
          <div className="divide-y divide-rp-border">
            {userPredictions.map((p) => (
              <div
                key={p.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {p.marketTitle}: <span className="text-rp-green">{p.optionLabel}</span>
                  </p>
                  <p className="text-rp-muted mt-0.5">
                    Staked {formatINR(p.points)} @ {Number(p.multiplier).toFixed(2)}x →
                    Potential {formatINR(p.potentialReward)}
                  </p>
                </div>
                <PredictionStatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
