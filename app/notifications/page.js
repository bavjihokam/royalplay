import { Bell } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { NotificationsClient } from "@/components/dashboard/NotificationsClient";
import { requireAuth } from "@/lib/auth";
import { getUserNotifications } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireAuth("/login?next=/notifications");
  const notifications = await getUserNotifications(user.id, { limit: 60 });

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Bell className="w-6 h-6 text-rp-green" />
          Notification Center
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Stay updated on match starts, settled predictions, virtual rewards, and platform announcements.
        </p>
      </div>

      <NotificationsClient initialNotifications={notifications} />
    </AppShell>
  );
}
