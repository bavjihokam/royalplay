"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Power } from "lucide-react";
import {
  adminCreateSportAction,
  adminToggleSportAction,
  adminCreateLeagueAction,
  adminCreateTeamAction,
} from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";
import { TeamCrest } from "@/components/ui/Badges";

export function SportsManagerClient({ sports = [], leagues = [], teams = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();
  const [busy, setBusy] = useState("");

  const [sportName, setSportName] = useState("");
  const [leagueSportId, setLeagueSportId] = useState(sports[0]?.id || "");
  const [leagueName, setLeagueName] = useState("");
  const [leagueCountry, setLeagueCountry] = useState("International");

  const [teamSportId, setTeamSportId] = useState(sports[0]?.id || "");
  const [teamName, setTeamName] = useState("");
  const [teamShort, setTeamShort] = useState("");
  const [teamColor, setTeamColor] = useState("#2775E8");
  const [teamLogo, setTeamLogo] = useState("");

  const onCreateSport = async (e) => {
    e.preventDefault();
    setBusy("sport");
    const res = await adminCreateSportAction({ name: sportName });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      setSportName("");
      router.refresh();
    } else toast.error(res.error);
  };

  const onToggleSport = async (sport) => {
    setBusy(`toggle_${sport.id}`);
    const res = await adminToggleSportAction({
      sportId: sport.id,
      isActive: !sport.isActive,
    });
    setBusy("");
    if (res.ok) {
      toast.success("Sport visibility updated.");
      router.refresh();
    } else toast.error(res.error);
  };

  const onCreateLeague = async (e) => {
    e.preventDefault();
    setBusy("league");
    const res = await adminCreateLeagueAction({
      sportId: leagueSportId,
      name: leagueName,
      country: leagueCountry,
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      setLeagueName("");
      router.refresh();
    } else toast.error(res.error);
  };

  const onCreateTeam = async (e) => {
    e.preventDefault();
    setBusy("team");
    const res = await adminCreateTeamAction({
      sportId: teamSportId,
      name: teamName,
      shortName: teamShort,
      primaryColor: teamColor,
      logoUrl: teamLogo,
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      setTeamName("");
      setTeamShort("");
      setTeamLogo("");
      router.refresh();
    } else toast.error(res.error);
  };

  const handleLogoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 120 * 1024) {
      toast.error("Team logo must be under 120KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setTeamLogo(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Add Sport */}
        <form onSubmit={onCreateSport} className="rp-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Create Sport Category</h2>
          <input
            type="text"
            required
            value={sportName}
            onChange={(e) => setSportName(e.target.value)}
            placeholder="e.g. Table Tennis"
            className="rp-input"
          />
          <button type="submit" disabled={busy === "sport"} className="rp-btn-primary w-full text-xs">
            {busy === "sport" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Sport
          </button>
        </form>

        {/* Add League */}
        <form onSubmit={onCreateLeague} className="rp-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Create League / Tournament</h2>
          <select
            value={leagueSportId}
            onChange={(e) => setLeagueSportId(e.target.value)}
            className="rp-input"
            required
          >
            {sports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={leagueName}
            onChange={(e) => setLeagueName(e.target.value)}
            placeholder="League Name"
            className="rp-input"
          />
          <input
            type="text"
            value={leagueCountry}
            onChange={(e) => setLeagueCountry(e.target.value)}
            placeholder="Country / Region"
            className="rp-input"
          />
          <button type="submit" disabled={busy === "league"} className="rp-btn-blue w-full text-xs">
            {busy === "league" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add League
          </button>
        </form>

        {/* Add Team */}
        <form onSubmit={onCreateTeam} className="rp-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Create Team / Competitor</h2>
          <select
            value={teamSportId}
            onChange={(e) => setTeamSportId(e.target.value)}
            className="rp-input"
            required
          >
            {sports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Team Name"
              className="rp-input col-span-2"
            />
            <input
              type="text"
              value={teamShort}
              onChange={(e) => setTeamShort(e.target.value)}
              placeholder="TAG"
              maxLength={5}
              className="rp-input"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={teamLogo}
              onChange={(e) => setTeamLogo(e.target.value)}
              placeholder="Logo URL (optional)"
              className="rp-input flex-1"
            />
            <input
              type="color"
              value={teamColor}
              onChange={(e) => setTeamColor(e.target.value)}
              className="w-10 h-10 rounded-lg bg-rp-bg border border-rp-border p-1 cursor-pointer"
              title="Team primary crest color"
            />
          </div>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleLogoFile}
            className="text-[11px] text-rp-muted file:mr-2 file:rounded-lg file:border-0 file:bg-rp-surface file:px-2.5 file:py-1 file:text-[11px] file:text-white"
          />
          <button type="submit" disabled={busy === "team"} className="rp-btn-primary w-full text-xs">
            {busy === "team" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Team
          </button>
        </form>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rp-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Sports ({sports.length})</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {sports.map((s) => (
              <div
                key={s.id}
                className="rounded-xl bg-rp-bg border border-rp-border px-3 py-2.5 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-white">{s.name}</p>
                  <p className="text-[10px] text-rp-muted">/{s.slug}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSport(s)}
                  disabled={busy === `toggle_${s.id}`}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 ${
                    s.isActive
                      ? "bg-rp-green/15 text-rp-green border-rp-green/40"
                      : "bg-rp-surface text-rp-muted border-rp-border"
                  }`}
                >
                  <Power className="w-3 h-3" />
                  {s.isActive ? "Active" : "Hidden"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rp-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Leagues ({leagues.length})</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {leagues.map((l) => (
              <div
                key={l.id}
                className="rounded-xl bg-rp-bg border border-rp-border px-3 py-2.5 text-xs"
              >
                <p className="font-bold text-white">{l.name}</p>
                <p className="text-[10px] text-rp-muted">
                  {l.sportName} · {l.country} · {l.season}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rp-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Teams ({teams.length})</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {teams.map((t) => (
              <div
                key={t.id}
                className="rounded-xl bg-rp-bg border border-rp-border px-3 py-2 flex items-center gap-2.5 text-xs"
              >
                <TeamCrest team={t} size="sm" />
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{t.name}</p>
                  <p className="text-[10px] text-rp-muted">
                    {t.sportName} · {t.shortName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
