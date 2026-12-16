import { Megaphone } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { NotificationsAdminClient } from "@/components/admin/NotificationsAdminClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Announcements & Notifications" };

export default async function AdminNotificationsPage() {
  const db = await getDb();
  const [announcements, users] = await Promise.all([
    db
      .collection(COLLECTIONS.ANNOUNCEMENTS)
      .find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray(),
    db
      .collection(COLLECTIONS.USERS)
      .find({}, { projection: { username: 1, email: 1 } })
      .sort({ username: 1 })
      .limit(200)
      .toArray(),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Megaphone className="w-6 h-6 text-rp-green" />
          Announcements & Notifications
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Broadcast dashboard announcements and deliver direct alerts to RoyalPlay users.
        </p>
      </div>

      <NotificationsAdminClient
        announcements={serializeDoc(announcements)}
        users={serializeDoc(users)}
      />
    </div>
  );
}
