"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Crown,
  Home,
  Radio,
  Trophy,
  Wallet,
  Bell,
  User,
  Settings,
  Shield,
  Ticket,
  CalendarClock,
  CheckSquare,
  ListOrdered,
  ReceiptText,
  LogOut,
  Wifi,
  Sparkles,
  ArrowDownToLine,
  ArrowUpFromLine,
} from "lucide-react";
import { useAppContext } from "@/components/ui/ToastProvider";
import { useRealtime } from "@/hooks/useRealtime";
import { SportIcon } from "@/components/ui/SportIcon";
import { PwaRegistrar } from "@/components/layout/PwaRegistrar";
import { PredictionSlipModal } from "@/components/predictions/PredictionSlipModal";
import { logoutAction } from "@/app/actions/auth";
import { formatINR } from "@/lib/utils";

const TOP_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/live", label: "Live", icon: Radio },
  { href: "/upcoming", label: "Upcoming", icon: CalendarClock },
  { href: "/sports", label: "Sports", icon: Trophy },
  { href: "/predictions", label: "Predictions", icon: Sparkles },
  { href: "/results", label: "Results", icon: CheckSquare },
  { href: "/leaderboard", label: "Leaderboard", icon: ListOrdered },
];

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/live", label: "Live", icon: Radio },
  { href: "/sports", label: "Sports", icon: Trophy },
  { href: "/my-predictions", label: "My Picks", icon: Ticket },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

export function AppShellClient({ children, sports = [], showDemoBanner = true }) {
  const pathname = usePathname();
  const {
    user,
    balance,
    setBalance,
    unreadCount,
    setUnreadCount,
    toast,
  } = useAppContext();

  const { transport } = useRealtime({
    userId: user?.id || null,
    onWalletUpdate: (payload) => {
      if (typeof payload?.balance === "number") {
        setBalance(payload.balance);
      }
    },
    onNotification: (notif) => {
      setUnreadCount((c) => c + 1);
      if (notif?.title) {
        toast.info(`${notif.title}: ${notif.message || ""}`);
      }
    },
  });

  const isAdmin = user && (user.role === "admin" || user.role === "super_admin");

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-rp-bg text-white pb-20 lg:pb-0">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-rp-surface/95 backdrop-blur-md border-b border-rp-border">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-3">
          {/* Logo + Primary Links */}
          <div className="flex items-center gap-5 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rp-green to-rp-blue flex items-center justify-center shadow-rp-glow">
                <Crown className="w-5 h-5 text-[#06140E]" />
              </div>
              <div className="leading-tight">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                  Royal<span className="text-rp-green">Play</span>
                </span>
                <span className="hidden sm:block text-[10px] font-medium text-rp-muted -mt-0.5">
                  Virtual Sports Arena
                </span>
              </div>
            </Link>

            <nav className="hidden xl:flex items-center gap-1">
              {TOP_NAV.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                      active
                        ? "bg-rp-card text-rp-green border border-rp-green/30"
                        : "text-rp-muted hover:text-white hover:bg-rp-card/60"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Transport status indicator (subtle) */}
            <span
              className="hidden md:inline-flex items-center gap-1 rounded-lg bg-rp-bg border border-rp-border px-2 py-1 text-[10px] font-medium text-rp-muted"
              title={`Real-time transport: ${transport}`}
            >
              <Wifi
                className={`w-3 h-3 ${
                  transport === "socket.io"
                    ? "text-rp-green"
                    : "text-rp-blue"
                }`}
              />
              {transport === "socket.io" ? "Live WS" : "Auto Sync"}
            </span>

            {user ? (
              <>
                <Link
                  href="/wallet"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rp-bg border border-rp-green/40 hover:border-rp-green px-3 py-1.5 text-xs font-extrabold text-rp-green transition"
                  title="INR Wallet Balance"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>{formatINR(balance ?? user.walletBalance ?? 0)}</span>
                </Link>

                <Link
                  href="/deposit"
                  className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-rp-green hover:bg-rp-greenDark text-[#06140E] px-3 py-1.5 text-xs font-extrabold transition"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  Deposit
                </Link>

                <Link
                  href="/notifications"
                  className="relative w-9 h-9 rounded-xl bg-rp-bg border border-rp-border hover:border-rp-blue flex items-center justify-center text-rp-muted hover:text-white transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rp-green text-[#06140E] text-[10px] font-extrabold flex items-center justify-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </Link>

                {isAdmin ? (
                  <Link
                    href="/admin/dashboard"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-rp-blue/15 border border-rp-blue/40 hover:bg-rp-blue/25 px-3 py-1.5 text-xs font-bold text-blue-300 transition"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Admin
                  </Link>
                ) : null}

                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 rounded-xl bg-rp-card border border-rp-border hover:border-rp-green/50 px-2.5 py-1.5 text-xs font-semibold transition"
                >
                  <div className="w-6 h-6 rounded-lg bg-rp-blue/20 text-rp-blue flex items-center justify-center font-bold text-[11px] overflow-hidden">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      user.username?.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <span className="hidden sm:inline max-w-[90px] truncate">
                    {user.username}
                  </span>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="rp-btn-ghost py-2 px-3 text-xs">
                  Login
                </Link>
                <Link href="/register" className="rp-btn-primary py-2 px-3.5 text-xs">
                  Join Free
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Live feed & UPI status strip */}
        {showDemoBanner ? (
          <div className="bg-rp-bg/90 border-t border-rp-border/70 px-3 py-1 text-center text-[11px] text-rp-muted">
            <span className="text-rp-green font-semibold">
              Live Sports API + UPI INR Wallet:
            </span>{" "}
            Real-time fixtures synced across Cricket, Football, Basketball & Hockey. Deposit via UPI & Withdraw with Admin UTR verification.
          </div>
        ) : null}
      </header>

      {/* Main Content Grid (Desktop Sidebar + Page Content) */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-rp-border bg-rp-surface/50 p-4 space-y-6">
          {/* Quick Navigation */}
          <div className="space-y-1">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-rp-muted mb-2">
              Arena Navigation
            </p>
            {TOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    active
                      ? "bg-rp-green/15 text-rp-green border border-rp-green/30"
                      : "text-rp-muted hover:text-white hover:bg-rp-card"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Sports Directory */}
          <div className="space-y-1">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-rp-muted mb-2">
              Sports Categories
            </p>
            {sports.map((sport) => {
              const active = pathname === `/sports/${sport.slug}`;
              return (
                <Link
                  key={sport.slug}
                  href={`/sports/${sport.slug}`}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                    active
                      ? "bg-rp-blue/15 text-white border border-rp-blue/40"
                      : "text-rp-muted hover:text-white hover:bg-rp-card"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <SportIcon slug={sport.slug} className="w-3.5 h-3.5 text-rp-green shrink-0" />
                    <span className="truncate">{sport.name}</span>
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {sport.liveCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded bg-rp-green/20 text-rp-green text-[10px] font-bold">
                        {sport.liveCount}
                      </span>
                    ) : null}
                    <span className="text-[10px] text-rp-muted">
                      {sport.totalActive || 0}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Account Menu */}
          {user ? (
            <div className="space-y-1 pt-2 border-t border-rp-border">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-rp-muted mb-2">
                My Account
              </p>
              {[
                { href: "/my-predictions", label: "My Predictions", icon: Ticket },
                { href: "/wallet", label: "INR Wallet", icon: Wallet },
                { href: "/deposit", label: "Deposit (UPI)", icon: ArrowDownToLine },
                { href: "/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
                { href: "/transactions", label: "Transactions", icon: ReceiptText },
                { href: "/notifications", label: "Notifications", icon: Bell },
                { href: "/profile", label: "Profile", icon: User },
                { href: "/settings", label: "Settings", icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      active
                        ? "bg-rp-card text-white border border-rp-border"
                        : "text-rp-muted hover:text-white hover:bg-rp-card"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}

              {isAdmin ? (
                <Link
                  href="/admin/dashboard"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rp-blue hover:bg-rp-blue/15 transition"
                >
                  <Shield className="w-4 h-4" />
                  Admin Panel
                </Link>
              ) : null}

              <form action={logoutAction} className="pt-2">
                <button
                  type="submit"
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rp-red hover:bg-rp-red/10 transition"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </form>
            </div>
          ) : null}
        </aside>

        {/* Main View */}
        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6 space-y-6">
          {children}

          {/* Footer */}
          <footer className="mt-10 pt-6 border-t border-rp-border text-xs text-rp-muted flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-bold text-white">
                RoyalPlay — Live Sports Prediction Platform (INR ₹)
              </p>
              <p className="max-w-xl leading-relaxed">
                18+ Only. Play responsibly. Manual UPI deposits & withdrawals are
                verified by administrators with immutable ledger auditing.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/sports" className="hover:text-white">
                Sports
              </Link>
              <Link href="/live" className="hover:text-white">
                Live
              </Link>
              <Link href="/leaderboard" className="hover:text-white">
                Leaderboard
              </Link>
              <Link href="/wallet" className="hover:text-white">
                Virtual Wallet
              </Link>
              <Link href="/settings" className="hover:text-white">
                Settings
              </Link>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-rp-surface/95 backdrop-blur-md border-t border-rp-border px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl min-h-[48px] transition ${
                  active
                    ? "text-rp-green bg-rp-green/10"
                    : "text-rp-muted hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold mt-0.5">
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <PredictionSlipModal />
      <PwaRegistrar />
    </div>
  );
}
