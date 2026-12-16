import Link from "next/link";

export function MatchCardSkeleton() {
  return (
    <div className="rp-card p-4 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-36 rounded bg-rp-surface" />
        <div className="h-5 w-16 rounded-full bg-rp-surface" />
      </div>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rp-surface" />
            <div className="h-4 w-28 rounded bg-rp-surface" />
          </div>
          <div className="h-5 w-12 rounded bg-rp-surface" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rp-surface" />
            <div className="h-4 w-24 rounded bg-rp-surface" />
          </div>
          <div className="h-5 w-12 rounded bg-rp-surface" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="h-10 rounded-xl bg-rp-surface" />
        <div className="h-10 rounded-xl bg-rp-surface" />
        <div className="h-10 rounded-xl bg-rp-surface" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-36 rounded-2xl bg-rp-card border border-rp-border animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <MatchCardSkeleton />
        <MatchCardSkeleton />
        <MatchCardSkeleton />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, actionLabel, actionHref }) {
  return (
    <div className="rp-card p-8 text-center flex flex-col items-center justify-center gap-3">
      {Icon ? (
        <div className="w-12 h-12 rounded-2xl bg-rp-surface border border-rp-border flex items-center justify-center text-rp-muted">
          <Icon className="w-6 h-6" />
        </div>
      ) : null}
      <h3 className="text-base font-bold text-white">{title}</h3>
      {description ? (
        <p className="text-sm text-rp-muted max-w-md">{description}</p>
      ) : null}
      {actionLabel && actionHref ? (
        <Link href={actionHref} className="rp-btn-primary mt-1">
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
