import { Settings } from "lucide-react";
import { getAppSettings } from "@/lib/settings";
import { getSportsApiStatus } from "@/services/sports-api";
import { SettingsAdminClient } from "@/components/admin/SettingsAdminClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Settings" };

export default async function AdminSettingsPage() {
  const settings = await getAppSettings();
  const sportsApiStatus = getSportsApiStatus();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-rp-blue" />
          Platform Settings
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Manage virtual welcome bonuses, prediction entry limits, maintenance mode, and data feed status.
        </p>
      </div>

      <SettingsAdminClient
        settings={settings}
        sportsApiStatus={sportsApiStatus}
      />
    </div>
  );
}
