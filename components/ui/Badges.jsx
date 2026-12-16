import { dataSourceLabel } from "@/lib/utils";

export function MatchStatusBadge({ status, clock = "" }) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rp-green/15 border border-rp-green/40 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-rp-green">
        <span className="w-1.5 h-1.5 rounded-full bg-rp-green animate-pulse" />
        LIVE{clock ? ` · ${clock}` : ""}
      </span>
    );
  }
  if (status === "upcoming") {
    return (
      <span className="inline-flex items-center rounded-full bg-rp-blue/15 border border-rp-blue/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rp-blue">
        Upcoming
      </span>
    );
  }
  if (status === "paused") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-500/15 border border-amber-500/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-400">
        Paused
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-500/20 border border-slate-500/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-300">
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-rp-red/15 border border-rp-red/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rp-red">
      Cancelled
    </span>
  );
}

export function PredictionStatusBadge({ status }) {
  const styles = {
    pending: "bg-rp-blue/15 text-rp-blue border-rp-blue/30",
    won: "bg-rp-green/15 text-rp-green border-rp-green/30",
    lost: "bg-rp-red/15 text-rp-red border-rp-red/30",
    voided: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
        styles[status] || styles.pending
      }`}
    >
      {status}
    </span>
  );
}

export function DataSourceBadge({ source }) {
  const isOfficial = source === "official_api";
  const isAdmin = source === "admin_managed";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
        isOfficial
          ? "bg-rp-green/10 border-rp-green/30 text-rp-green"
          : isAdmin
          ? "bg-rp-blue/10 border-rp-blue/30 text-blue-300"
          : "bg-rp-surface border-rp-border text-rp-muted"
      }`}
      title="Data provenance indicator"
    >
      {dataSourceLabel(source)}
    </span>
  );
}

export function TeamCrest({ team, size = "md" }) {
  const dim =
    size === "lg"
      ? "w-12 h-12 text-sm rounded-2xl"
      : size === "sm"
      ? "w-7 h-7 text-[10px] rounded-lg"
      : "w-9 h-9 text-xs rounded-xl";

  if (team?.logoUrl) {
    return (
      <img
        src={team.logoUrl}
        alt={team.name || "Team"}
        className={`${dim} object-cover border border-rp-border bg-rp-bg shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} flex items-center justify-center font-extrabold text-white shrink-0 border border-white/15 shadow-sm`}
      style={{
        background: `linear-gradient(135deg, ${team?.primaryColor || "#2775E8"}, #101318)`,
      }}
    >
      {(team?.shortName || team?.name?.slice(0, 3) || "RP").toUpperCase()}
    </div>
  );
}
