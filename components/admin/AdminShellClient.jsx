"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  LayoutDashboard,
  Users,
  Trophy,
  CalendarRange,
  Sliders,
  Ticket,
  CheckCircle2,
  Coins,
  ReceiptText,
  Megaphone,
  BarChart3,
  FileSearch,
  Settings,
  ArrowLeft,
  Menu,
  X,
  Crown,
  ArrowDownToLine,
  ArrowUpFromLine,
} from "lucide-react";

const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/deposits", label: "UPI Deposits", icon: ArrowDownToLine },
  { href: "/admin/withdrawals", label: "Withdrawals", icon: ArrowUpFromLine },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/sports", label: "Sports & Teams", icon: Trophy },
  { href: "/admin/matches", label: "Matches & API Sync", icon: CalendarRange },
  { href: "/admin/markets", label: "Markets", icon: Sliders },
  { href: "/admin/predictions", label: "Predictions", icon: Ticket },
  { href: "/admin/results", label: "Results & Settlement", icon: CheckCircle2 },
  { href: "/admin/virtual-coins", label: "Wallet Adjustments", icon: Coins },
  { href: "/admin/transactions", label: "Transactions", icon: ReceiptText },
  { href: "/admin/notifications", label: "Announcements", icon: Megaphone },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: FileSearch },
  { href: "/admin/settings", label: "Settings & UPI", icon: Settings },
];

export function AdminShellClient({ children, adminUser }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const NavItems = ({ onSelect }) => (
    <nav className="space-y-1">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onSelect}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
              active
                ? "bg-rp-blue text-white shadow-rp-blue"
                : "text-rp-muted hover:text-white hover:bg-rp-card"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-rp-bg text-white flex flex-col">
      {/* Admin Topbar */}
      <header className="sticky top-0 z-40 h-16 bg-rp-surface border-b border-rp-border px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden w-9 h-9 rounded-xl bg-rp-bg border border-rp-border flex items-center justify-center text-white"
            aria-label="Toggle admin menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link href="/admin/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rp-blue to-rp-green flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#06140E]" />
            </div>
            <div className="leading-tight">
              <span className="text-base font-black">
                Royal<span className="text-rp-green">Play</span>{" "}
                <span className="text-rp-blue text-xs font-extrabold uppercase">
                  Admin
                </span>
              </span>
              <span className="hidden sm:block text-[10px] text-rp-muted">
                RBAC Protected Operations Console
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-rp-bg border border-rp-border px-3 py-1.5 text-xs">
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold text-white">{adminUser.username}</span>
            <span className="text-[10px] uppercase text-rp-blue font-bold">
              {adminUser.role.replace("_", " ")}
            </span>
          </span>
          <Link href="/" className="rp-btn-ghost py-2 px-3 text-xs">
            <ArrowLeft className="w-3.5 h-3.5" />
            User App
          </Link>
        </div>
      </header>

      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-rp-border bg-rp-surface/50 p-4">
          <NavItems />
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="lg:hidden fixed inset-0 top-16 z-30 bg-black/70 backdrop-blur-sm">
            <div className="w-64 h-full bg-rp-surface border-r border-rp-border p-4 overflow-y-auto">
              <NavItems onSelect={() => setMobileOpen(false)} />
            </div>
          </div>
        ) : null}

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-6">{children}</main>
      </div>
    </div>
  );
}
