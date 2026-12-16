import Link from "next/link";
import {
  User,
  Calendar,
  Coins,
  Trophy,
  Target,
  Settings,
  Ticket,
  Shield,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PredictionStatusBadge } from "@/components/ui/Badges";
import { requireAuth } from "@/lib/auth";
import { getUserPredictionStats, getUserPredictions } from "@/lib/queries";
import { formatINR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Profile" };

export default async function ProfilePage() {
  const user = await requireAuth("/login?next=/profile");
  const [stats, recentPreds] = await Promise.all([
    getUserPredictionStats(user.id),
    getUserPredictions(user.id, { limit: 8 }),
  ]);

  return (
    <AppShell>
      {/* Profile Hero */}
      <section className="rp-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rp-green to-rp-blue flex items-center justify-center text-xl font-black text-[#06140E] overflow-hidden shrink-0 border-2 border-rp-border">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.username}
                className="w-full h-full object-cover"
              />
            ) : (
              user.username.slice(0, 2).toUpperCase()
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white">{user.username}</h1>
              <span className="rounded-full bg-rp-blue/15 border border-rp-blue/30 px-2.5 py-0.5 text-[10px] font-bold uppercase text-blue-300">
                {user.role.replace("_", " ")}
              </span>
            </div>
            <p className="text-xs text-rp-muted">{user.email}</p>
            <p className="text-xs text-rp-muted flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Member since {formatDateTime(user.createdAt)}
            </p>
            {user.bio ? (
              <p className="text-xs text-slate-200 pt-1 max-w-lg">{user.bio}</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/settings" className="rp-btn-ghost text-xs">
            <Settings className="w-4 h-4" />
            Edit Profile
          </Link>
          {user.role === "admin" || user.role === "super_admin" ? (
            <Link href="/admin/dashboard" className="rp-btn-blue text-xs">
              <Shield className="w-4 h-4" />
              Admin Panel
            </Link>
          ) : null}
        </div>
      </section>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-rp-green" /> INR Wallet Balance
          </p>
          <p className="text-2xl font-black text-rp-green mt-1">
            {formatINR(user.walletBalance)}
          </p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Ticket className="w-4 h-4 text-rp-blue" /> Total Predictions
          </p>
          <p className="text-2xl font-black mt-1">{stats.totalPredictions}</p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" /> Correct Predictions
          </p>
          <p className="text-2xl font-black text-rp-green mt-1">
            {stats.wonPredictions}
          </p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted flex items-center gap-1.5">
            <Target className="w-4 h-4 text-rp-blue" /> Prediction Accuracy
          </p>
          <p className="text-2xl font-black mt-1">{stats.accuracy}%</p>
        </div>
      </div>

      {/* Recent Prediction History */}
      <section className="rp-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <User className="w-4 h-4 text-rp-green" />
            Recent Prediction History
          </h2>
          <Link href="/my-predictions" className="text-xs font-semibold text-rp-blue">
            View All
          </Link>
        </div>
        {recentPreds.items.length === 0 ? (
          <p className="text-xs text-rp-muted">
            You have not placed any virtual predictions yet.
          </p>
        ) : (
          <div className="divide-y divide-rp-border">
            {recentPreds.items.map((p) => (
              <div
                key={p.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <Link
                    href={`/match/${p.matchId}`}
                    className="font-bold text-white hover:text-rp-green"
                  >
                    {p.matchTitle}
                  </Link>
                  <p className="text-rp-muted mt-0.5">
                    {p.marketTitle}: {p.optionLabel} ({Number(p.multiplier).toFixed(2)}x) ·{" "}
                    {formatINR(p.points)}
                  </p>
                </div>
                <PredictionStatusBadge status={p.status} />
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
