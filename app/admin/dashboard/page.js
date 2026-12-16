import Link from "next/link";
import {
  Users,
  Radio,
  CalendarClock,
  CheckCircle2,
  Ticket,
  Coins,
  Plus,
  FileSearch,
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
} from "lucide-react";
import { getAdminDashboardAnalytics } from "@/lib/queries";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { SportsApiSyncButton } from "@/components/admin/SportsApiSyncButton";
import { PredictionStatusBadge } from "@/components/ui/Badges";
import { formatCoins, formatINR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const analytics = await getAdminDashboardAnalytics();

  const kpis = [
    {
      label: "Registered Users",
      value: analytics.users.total,
      sub: `${analytics.users.active} active · ${analytics.users.suspended} suspended`,
      icon: Users,
      accent: "text-rp-blue",
    },
    {
      label: "Total Matches",
      value: analytics.matches.total,
      sub: `${analytics.matches.live} live · ${analytics.matches.upcoming} upcoming · ${analytics.matches.completed} done`,
      icon: Radio,
      accent: "text-rp-green",
    },
    {
      label: "Virtual Predictions",
      value: analytics.predictions.total,
      sub: `${analytics.predictions.pending} pending · ${analytics.predictions.won} won · ${analytics.predictions.lost} lost`,
      icon: Ticket,
      accent: "text-amber-400",
    },
    {
      label: "Total INR Wallet Balances",
      value: formatINR(analytics.economy.coinsInCirculation),
      sub: `Deposited: ${formatINR(analytics.economy.totalDeposited)} · Withdrawn: ${formatINR(analytics.economy.totalWithdrawn)}`,
      icon: Coins,
      accent: "text-rp-green",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black">Admin Command Center</h1>
          <p className="text-sm text-rp-muted mt-1">
            Platform telemetry, virtual coin circulation, match operations, and audit monitoring.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SportsApiSyncButton className="rp-btn-ghost text-xs border-rp-green/40 text-rp-green" />
          <Link href="/admin/matches/create" className="rp-btn-primary text-xs">
            <Plus className="w-4 h-4" />
            Create Match
          </Link>
          <Link href="/admin/results" className="rp-btn-blue text-xs">
            <CheckCircle2 className="w-4 h-4" />
            Settle Results
          </Link>
        </div>
      </div>

      {/* Pending UPI Deposits & Withdrawals Action Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/admin/deposits?status=pending"
          className="rp-card p-4 flex items-center justify-between hover:border-rp-green/60 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rp-green/15 border border-rp-green/40 flex items-center justify-center text-rp-green">
              <ArrowDownToLine className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-rp-muted">Pending UPI Deposits</p>
              <p className="text-lg font-black text-white">
                {analytics.payments?.pendingDeposits || 0} Requests
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-rp-green">Verify UTRs →</span>
        </Link>

        <Link
          href="/admin/withdrawals?status=pending"
          className="rp-card p-4 flex items-center justify-between hover:border-rp-blue/60 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rp-blue/15 border border-rp-blue/40 flex items-center justify-center text-rp-blue">
              <ArrowUpFromLine className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-rp-muted">Pending Withdrawals</p>
              <p className="text-lg font-black text-white">
                {analytics.payments?.pendingWithdrawals || 0} Requests ({formatINR(analytics.economy.lockedBalance)} locked)
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-rp-blue">Process Payouts →</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rp-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rp-muted">
                  {k.label}
                </span>
                <Icon className={`w-4 h-4 ${k.accent}`} />
              </div>
              <p className="text-2xl font-black text-white">{k.value}</p>
              <p className="text-[11px] text-rp-muted">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Match Status Mini Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Live Matches", val: analytics.matches.live, color: "text-rp-green" },
          { label: "Upcoming", val: analytics.matches.upcoming, color: "text-rp-blue" },
          { label: "Paused", val: analytics.matches.paused, color: "text-amber-400" },
          { label: "Completed", val: analytics.matches.completed, color: "text-slate-200" },
          { label: "Pending Picks", val: analytics.predictions.pending, color: "text-rp-blue" },
        ].map((item) => (
          <div key={item.label} className="rp-surface p-3.5 text-center">
            <p className={`text-xl font-black ${item.color}`}>{item.val}</p>
            <p className="text-[11px] text-rp-muted mt-0.5">{item.label}</p>
          </div>
        ))}
      </div>

      {/* Recharts Analytics */}
      <AdminCharts
        predictionsBySport={analytics.charts.predictionsBySport}
        predictionOutcomes={analytics.charts.predictionOutcomes}
      />

      {/* Recent Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Recent Predictions */}
        <section className="rp-card overflow-hidden">
          <div className="px-5 py-4 border-b border-rp-border flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Activity className="w-4 h-4 text-rp-green" />
              Recent Virtual Predictions
            </h2>
            <Link
              href="/admin/predictions"
              className="text-xs text-rp-blue font-semibold"
            >
              View All
            </Link>
          </div>
          <div className="divide-y divide-rp-border">
            {analytics.recentPredictions.length === 0 ? (
              <p className="p-5 text-xs text-rp-muted">No predictions yet.</p>
            ) : (
              analytics.recentPredictions.map((p) => (
                <div
                  key={p.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">
                      {p.username} · {p.matchTitle}
                    </p>
                    <p className="text-rp-muted truncate">
                      {p.marketTitle}: {p.optionLabel} ({formatCoins(p.points)} VC @{" "}
                      {Number(p.multiplier).toFixed(2)}x)
                    </p>
                  </div>
                  <PredictionStatusBadge status={p.status} />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Admin Audit Logs */}
        <section className="rp-card overflow-hidden">
          <div className="px-5 py-4 border-b border-rp-border flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <FileSearch className="w-4 h-4 text-rp-blue" />
              Recent Admin Audit Logs
            </h2>
            <Link
              href="/admin/audit-logs"
              className="text-xs text-rp-blue font-semibold"
            >
              Full Audit Trail
            </Link>
          </div>
          <div className="divide-y divide-rp-border">
            {analytics.recentLogs.length === 0 ? (
              <p className="p-5 text-xs text-rp-muted">No admin actions logged yet.</p>
            ) : (
              analytics.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">
                      {log.adminUsername}{" "}
                      <span className="text-rp-green font-mono">{log.action}</span>
                    </p>
                    <p className="text-rp-muted truncate">
                      {log.reason || `${log.targetType} (${log.targetId || "global"})`}
                    </p>
                  </div>
                  <span className="text-[10px] text-rp-muted shrink-0">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
