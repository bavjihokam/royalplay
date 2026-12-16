"use client";

import { useState, useCallback, useEffect } from "react";
import { Radio, RefreshCw, Wifi } from "lucide-react";
import { MatchCard } from "@/components/matches/MatchCard";
import { EmptyState } from "@/components/ui/Skeletons";
import { useRealtime } from "@/hooks/useRealtime";
import { SportIcon } from "@/components/ui/SportIcon";

export function LiveMatchesBoard({ initialMatches = [], sports = [] }) {
  const [matches, setMatches] = useState(initialMatches);
  const [selectedSport, setSelectedSport] = useState("all");
  const [lastSync, setLastSync] = useState("Live");
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setLastSync(new Date().toLocaleTimeString());
  }, []);

  const refreshFromServer = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.matches)) {
          setMatches(data.matches);
          setLastSync(new Date().toLocaleTimeString());
        }
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  const { transport } = useRealtime({
    onMatchUpdate: (payload) => {
      if (payload?.bulkMatches) {
        setMatches(payload.bulkMatches);
        setLastSync(new Date().toLocaleTimeString());
        return;
      }
      if (payload?.matchId) {
        setMatches((prev) =>
          prev.map((m) =>
            m.id === payload.matchId
              ? {
                  ...m,
                  score: payload.score || m.score,
                  stats: payload.stats || m.stats,
                  status: payload.status || m.status,
                  marketsOpen:
                    typeof payload.marketsOpen === "boolean"
                      ? payload.marketsOpen
                      : m.marketsOpen,
                  lastUpdatedAt: payload.lastUpdatedAt || new Date().toISOString(),
                }
              : m
          )
        );
        setLastSync(new Date().toLocaleTimeString());
      }
    },
    onMarketUpdate: () => {
      refreshFromServer();
    },
  });

  const filtered =
    selectedSport === "all"
      ? matches
      : matches.filter((m) => m.sportSlug === selectedSport);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedSport("all")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition shrink-0 ${
              selectedSport === "all"
                ? "bg-rp-green text-[#06140E] border-rp-green"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            All Live ({matches.length})
          </button>
          {sports.map((s) => {
            const count = matches.filter((m) => m.sportSlug === s.slug).length;
            return (
              <button
                key={s.slug}
                type="button"
                onClick={() => setSelectedSport(s.slug)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 shrink-0 ${
                  selectedSport === s.slug
                    ? "bg-rp-blue text-white border-rp-blue"
                    : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
                }`}
              >
                <SportIcon slug={s.slug} className="w-3.5 h-3.5" />
                {s.name}
                <span className="opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-rp-muted">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rp-surface border border-rp-border">
            <Wifi className="w-3.5 h-3.5 text-rp-green" />
            {transport === "socket.io" ? "Socket.IO Live" : "Auto Polling"} ·{" "}
            {lastSync}
          </span>
          <button
            type="button"
            onClick={refreshFromServer}
            disabled={syncing}
            className="rp-btn-ghost py-1.5 px-3 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            Sync
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No Live Matches in This Category"
          description="Check Upcoming Matches or another sport category to submit virtual predictions."
          actionLabel="View Upcoming Matches"
          actionHref="/upcoming"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
