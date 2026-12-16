import { getSportsWithCounts } from "@/lib/queries";
import { getAppSettings } from "@/lib/settings";
import { AppShellClient } from "@/components/layout/AppShellClient";

export async function AppShell({ children }) {
  const [sports, settings] = await Promise.all([
    getSportsWithCounts(),
    getAppSettings(),
  ]);

  return (
    <AppShellClient
      sports={sports}
      showDemoBanner={settings.showDemoBanner !== false}
    >
      {children}
    </AppShellClient>
  );
}
