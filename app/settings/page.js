import { Settings } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsClient } from "@/components/dashboard/SettingsClient";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account Settings" };

export default async function SettingsPage() {
  const user = await requireAuth("/login?next=/settings");

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-rp-blue" />
          Account Settings
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Manage your RoyalPlay profile, security password, notifications, and PWA preferences.
        </p>
      </div>

      <SettingsClient user={user} />
    </AppShell>
  );
}
