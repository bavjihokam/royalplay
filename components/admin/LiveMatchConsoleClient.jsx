"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Play,
  Pause,
  CheckCircle2,
  XOctagon,
  Save,
  Lock,
  Unlock,
  Plus,
  Loader2,
  ExternalLink,
} from "lucide-react";
import {
  adminUpdateMatchScoreAction,
  adminTransitionMatchStatusAction,
  adminToggleMarketStatusAction,
  adminCreateMarketAction,
} from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";
import { MatchStatusBadge, DataSourceBadge } from "@/components/ui/Badges";

export function LiveMatchConsoleClient({ match }) {
  const router = useRouter();
  const { toast } = useAppContext();
  const [busy, setBusy] = useState("");

  const [teamAScore, setTeamAScore] = useState(match.score?.teamA ?? "0");
  const [teamBScore, setTeamBScore] = useState(match.score?.teamB ?? "0");
  const [period, setPeriod] = useState(match.score?.period ?? "");
  const [clock, setClock] = useState(match.score?.clock ?? "");
  const [detail, setDetail] = useState(match.score?.detail ?? "");
  const [marketsOpen, setMarketsOpen] = useState(match.marketsOpen !== false);
  const [isFeatured, setIsFeatured] = useState(Boolean(match.isFeatured));
  const [dataSource, setDataSource] = useState(match.dataSource || "admin_managed");
  const [statsText, setStatsText] = useState(() =>
    Object.entries(match.stats || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n")
  );

  // Custom Market Builder
  const [newMarketTitle, setNewMarketTitle] = useState("");
  const [opt1Label, setOpt1Label] = useState("");
  const [opt1Mult, setOpt1Mult] = useState("1.85");
  const [opt2Label, setOpt2Label] = useState("");
  const [opt2Mult, setOpt2Mult] = useState("1.95");

  const handleScoreSave = async (e) => {
    e.preventDefault();
    setBusy("score");
    const parsedStats = {};
    for (const line of statsText.split("\n")) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        const k = line.slice(0, idx).trim();
        const v = line.slice(idx + 1).trim();
        if (k && v) parsedStats[k] = v;
      }
    }

    const res = await adminUpdateMatchScoreAction({
      matchId: match.id,
      teamAScore,
      teamBScore,
      period,
      clock,
      detail,
      stats: parsedStats,
      marketsOpen,
      isFeatured,
      dataSource,
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  };

  const handleStatusChange = async (nextStatus) => {
    setBusy(`status_${nextStatus}`);
    const res = await adminTransitionMatchStatusAction({
      matchId: match.id,
      status: nextStatus,
      reason: `Admin match console transitioned match to ${nextStatus}`,
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  };

  const handleMarketToggle = async (market) => {
    setBusy(`mk_${market.id}`);
    const next = market.status === "open" ? "closed" : "open";
    const res = await adminToggleMarketStatusAction({
      marketId: market.id,
      status: next,
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  };

  const handleAddMarket = async (e) => {
    e.preventDefault();
    setBusy("add_market");
    const res = await adminCreateMarketAction({
      matchId: match.id,
      title: newMarketTitle,
      options: [
        { label: opt1Label, multiplier: Number(opt1Mult) },
        { label: opt2Label, multiplier: Number(opt2Mult) },
      ],
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      setNewMarketTitle("");
      setOpt1Label("");
      setOpt2Label("");
      router.refresh();
    } else toast.error(res.error);
  };

  return (
    <div className="space-y-6">
      {/* Header Control Bar */}
      <div className="rp-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <MatchStatusBadge status={match.status} clock={match.score?.clock} />
            <DataSourceBadge source={match.dataSource} />
            <span className="text-xs text-rp-muted">{match.leagueName}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            {match.teamA?.name} vs {match.teamB?.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {match.status !== "live" && match.status !== "completed" && match.status !== "cancelled" ? (
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => handleStatusChange("live")}
              className="rp-btn-primary text-xs"
            >
              <Play className="w-3.5 h-3.5" />
              {match.status === "paused" ? "Resume Live" : "Start Match"}
            </button>
          ) : null}

          {match.status === "live" ? (
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => handleStatusChange("paused")}
              className="rp-btn-ghost text-xs border-amber-500/40 text-amber-300"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
          ) : null}

          {match.status !== "completed" && match.status !== "cancelled" ? (
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => handleStatusChange("completed")}
              className="rp-btn-blue text-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Complete Match
            </button>
          ) : null}

          {match.status !== "cancelled" && match.status !== "completed" ? (
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => handleStatusChange("cancelled")}
              className="rounded-xl bg-rp-red/15 hover:bg-rp-red/25 border border-rp-red/40 px-3 py-2 text-xs font-bold text-rp-red inline-flex items-center gap-1.5"
            >
              <XOctagon className="w-3.5 h-3.5" />
              Cancel & Void All
            </button>
          ) : null}

          <Link href={`/match/${match.id}`} className="rp-btn-ghost text-xs">
            User View
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Score & Telemetry Form */}
        <form onSubmit={handleScoreSave} className="rp-card p-5 space-y-4">
          <h2 className="text-base font-bold text-white">
            Live Scoreboard & Telemetry (Real-Time Broadcast)
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                {match.teamA?.name} Score
              </label>
              <input
                type="text"
                value={teamAScore}
                onChange={(e) => setTeamAScore(e.target.value)}
                className="rp-input font-bold"
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                {match.teamB?.name} Score
              </label>
              <input
                type="text"
                value={teamBScore}
                onChange={(e) => setTeamBScore(e.target.value)}
                className="rp-input font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Period / Innings / Set
              </label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="e.g. 2nd Half / 1st Innings"
                className="rp-input"
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Match Clock / Over
              </label>
              <input
                type="text"
                value={clock}
                onChange={(e) => setClock(e.target.value)}
                placeholder="e.g. 68' / 16.4 Ov"
                className="rp-input"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-rp-muted block mb-1">
              Live Status Note / Commentary
            </label>
            <input
              type="text"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="e.g. Powerplay ended, CRR 9.40"
              className="rp-input"
            />
          </div>

          <div>
            <label className="text-xs text-rp-muted block mb-1">
              Match Statistics (one per line: Key: Value)
            </label>
            <textarea
              rows={4}
              value={statsText}
              onChange={(e) => setStatsText(e.target.value)}
              className="rp-input font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-rp-border text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={marketsOpen}
                onChange={(e) => setMarketsOpen(e.target.checked)}
                className="accent-rp-green w-4 h-4"
              />
              Markets Open
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-rp-green w-4 h-4"
              />
              Featured Match
            </label>
            <select
              value={dataSource}
              onChange={(e) => setDataSource(e.target.value)}
              className="rp-input py-1.5 text-xs"
            >
              <option value="admin_managed">Admin Managed</option>
              <option value="demo">Demo Data</option>
              <option value="official_api">Official Feed</option>
            </select>
          </div>

          <button type="submit" disabled={busy === "score"} className="rp-btn-primary">
            {busy === "score" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Broadcast Score Update
          </button>
        </form>

        {/* Markets & Custom Market Builder */}
        <div className="space-y-5">
          <div className="rp-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                Prediction Markets ({match.markets?.length || 0})
              </h2>
              <Link
                href={`/admin/results?matchId=${match.id}`}
                className="text-xs font-bold text-rp-green hover:underline"
              >
                Settle Markets →
              </Link>
            </div>

            <div className="space-y-2.5">
              {(match.markets || []).map((mk) => (
                <div
                  key={mk.id}
                  className="rounded-xl bg-rp-bg border border-rp-border p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-white">{mk.title}</p>
                      <p className="text-[11px] text-rp-muted uppercase">
                        Status: {mk.status}
                      </p>
                    </div>
                    {mk.status === "open" || mk.status === "closed" ? (
                      <button
                        type="button"
                        disabled={busy === `mk_${mk.id}`}
                        onClick={() => handleMarketToggle(mk)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 ${
                          mk.status === "open"
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
                            : "bg-rp-green/15 text-rp-green border-rp-green/40"
                        }`}
                      >
                        {mk.status === "open" ? (
                          <>
                            <Lock className="w-3 h-3" /> Close
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3" /> Reopen
                          </>
                        )}
                      </button>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(mk.options || []).map((o) => (
                      <span
                        key={o.id}
                        className={`rounded-lg px-2 py-1 text-[11px] border ${
                          o.isWinner
                            ? "bg-rp-green/20 border-rp-green text-rp-green font-bold"
                            : "bg-rp-surface border-rp-border text-slate-200"
                        }`}
                      >
                        {o.label}: {Number(o.multiplier).toFixed(2)}x
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Custom Market */}
          <form onSubmit={handleAddMarket} className="rp-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">
              Add Custom Virtual Market
            </h3>
            <input
              type="text"
              required
              value={newMarketTitle}
              onChange={(e) => setNewMarketTitle(e.target.value)}
              placeholder="e.g. Next Over Boundary Scored?"
              className="rp-input"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={opt1Label}
                onChange={(e) => setOpt1Label(e.target.value)}
                placeholder="Option 1 (e.g. Yes)"
                className="rp-input col-span-2"
              />
              <input
                type="number"
                step="0.05"
                min="1.05"
                max="50"
                required
                value={opt1Mult}
                onChange={(e) => setOpt1Mult(e.target.value)}
                className="rp-input"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={opt2Label}
                onChange={(e) => setOpt2Label(e.target.value)}
                placeholder="Option 2 (e.g. No)"
                className="rp-input col-span-2"
              />
              <input
                type="number"
                step="0.05"
                min="1.05"
                max="50"
                required
                value={opt2Mult}
                onChange={(e) => setOpt2Mult(e.target.value)}
                className="rp-input"
              />
            </div>
            <button
              type="submit"
              disabled={busy === "add_market"}
              className="rp-btn-blue text-xs"
            >
              {busy === "add_market" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Add Market
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
