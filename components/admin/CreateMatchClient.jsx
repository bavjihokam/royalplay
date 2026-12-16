"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import { adminCreateMatchAction } from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";

export function CreateMatchClient({ sports = [], leagues = [], teams = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();

  const [sportId, setSportId] = useState(sports[0]?.id || "");
  const filteredLeagues = useMemo(
    () => leagues.filter((l) => l.sportId === sportId),
    [leagues, sportId]
  );
  const filteredTeams = useMemo(
    () => teams.filter((t) => t.sportId === sportId),
    [teams, sportId]
  );

  const [leagueId, setLeagueId] = useState(filteredLeagues[0]?.id || "");
  const [teamAId, setTeamAId] = useState(filteredTeams[0]?.id || "");
  const [teamBId, setTeamBId] = useState(filteredTeams[1]?.id || "");
  const [startTime, setStartTime] = useState(() => {
    const d = new Date(Date.now() + 2 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [status, setStatus] = useState("upcoming");
  const [dataSource, setDataSource] = useState("admin_managed");
  const [venue, setVenue] = useState("");
  const [isFeatured, setIsFeatured] = useState(true);
  const [generateDefaultMarkets, setGenerateDefaultMarkets] = useState(true);
  const [announceMatch, setAnnounceMatch] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSportChange = (newSportId) => {
    setSportId(newSportId);
    const nextLeagues = leagues.filter((l) => l.sportId === newSportId);
    const nextTeams = teams.filter((t) => t.sportId === newSportId);
    setLeagueId(nextLeagues[0]?.id || "");
    setTeamAId(nextTeams[0]?.id || "");
    setTeamBId(nextTeams[1]?.id || "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await adminCreateMatchAction({
      sportId,
      leagueId: leagueId || filteredLeagues[0]?.id,
      teamAId: teamAId || filteredTeams[0]?.id,
      teamBId: teamBId || filteredTeams[1]?.id,
      startTime,
      status,
      dataSource,
      venue,
      isFeatured,
      generateDefaultMarkets,
      announceMatch,
    });
    setSubmitting(false);

    if (res.ok) {
      toast.success(res.message);
      router.push(`/admin/matches/${res.matchId}`);
    } else {
      toast.error(res.error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rp-card p-6 max-w-2xl space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">Sport</label>
          <select
            value={sportId}
            onChange={(e) => onSportChange(e.target.value)}
            className="rp-input"
            required
          >
            {sports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">League</label>
          <select
            value={leagueId || filteredLeagues[0]?.id || ""}
            onChange={(e) => setLeagueId(e.target.value)}
            className="rp-input"
            required
          >
            {filteredLeagues.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">Team A (Home)</label>
          <select
            value={teamAId || filteredTeams[0]?.id || ""}
            onChange={(e) => setTeamAId(e.target.value)}
            className="rp-input"
            required
          >
            {filteredTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">Team B (Away)</label>
          <select
            value={teamBId || filteredTeams[1]?.id || ""}
            onChange={(e) => setTeamBId(e.target.value)}
            className="rp-input"
            required
          >
            {filteredTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Start Date & Time
          </label>
          <input
            type="datetime-local"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
            className="rp-input"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Initial Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rp-input"
          >
            <option value="upcoming">Upcoming</option>
            <option value="live">Live Now</option>
            <option value="paused">Paused</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Data Source Provenance
          </label>
          <select
            value={dataSource}
            onChange={(e) => setDataSource(e.target.value)}
            className="rp-input"
          >
            <option value="admin_managed">Admin Managed</option>
            <option value="demo">Demo Data</option>
            <option value="official_api">Official Live Feed</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-rp-muted block">
          Venue / Arena
        </label>
        <input
          type="text"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          placeholder="e.g. Royal Stadium Arena"
          className="rp-input"
        />
      </div>

      <div className="space-y-2.5 pt-2 border-t border-rp-border text-xs">
        <label className="flex items-center gap-2.5 text-slate-200">
          <input
            type="checkbox"
            checked={generateDefaultMarkets}
            onChange={(e) => setGenerateDefaultMarkets(e.target.checked)}
            className="accent-rp-green w-4 h-4"
          />
          Auto-generate sport-specific virtual prediction markets
        </label>
        <label className="flex items-center gap-2.5 text-slate-200">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            className="accent-rp-green w-4 h-4"
          />
          Feature this match on the Home Dashboard
        </label>
        <label className="flex items-center gap-2.5 text-slate-200">
          <input
            type="checkbox"
            checked={announceMatch}
            onChange={(e) => setAnnounceMatch(e.target.checked)}
            className="accent-rp-green w-4 h-4"
          />
          Publish match announcement card on Dashboard
        </label>
      </div>

      <button type="submit" disabled={submitting} className="rp-btn-primary">
        {submitting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Plus className="w-4 h-4" />
        )}
        Create Match & Open Markets
      </button>
    </form>
  );
}
