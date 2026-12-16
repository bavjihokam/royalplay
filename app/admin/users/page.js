import { Search, Users } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { requireAdmin } from "@/lib/auth";
import { serializeDoc } from "@/lib/db-utils";
import { UsersManagerClient } from "@/components/admin/UsersManagerClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Users" };

export default async function AdminUsersPage({ searchParams }) {
  const adminUser = await requireAdmin();
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const status = sp?.status || "all";
  const role = sp?.role || "all";

  const db = await getDb();
  const filter = {};
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ username: regex }, { email: regex }];
  }
  if (status !== "all") filter.status = status;
  if (role !== "all") filter.role = role;

  const rawUsers = await db
    .collection(COLLECTIONS.USERS)
    .find(filter, { projection: { passwordHash: 0, resetTokenHash: 0 } })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();

  const userIds = rawUsers.map((u) => u._id);
  const [wallets, predCounts] = await Promise.all([
    db
      .collection(COLLECTIONS.VIRTUAL_WALLETS)
      .find({ userId: { $in: userIds } })
      .toArray(),
    db
      .collection(COLLECTIONS.PREDICTIONS)
      .aggregate([
        { $match: { userId: { $in: userIds } } },
        { $group: { _id: "$userId", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const walletMap = new Map(wallets.map((w) => [String(w.userId), w.balance]));
  const predMap = new Map(predCounts.map((p) => [String(p._id), p.count]));

  const users = rawUsers.map((u) =>
    serializeDoc({
      ...u,
      walletBalance: walletMap.get(String(u._id)) ?? 0,
      predictionCount: predMap.get(String(u._id)) ?? 0,
    })
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Users className="w-6 h-6 text-rp-blue" />
          User Management ({users.length})
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Search users, inspect virtual balances, suspend/reactivate accounts, and manage roles.
        </p>
      </div>

      <form method="GET" className="rp-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-rp-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search username or email..."
            className="rp-input pl-9"
          />
        </div>
        <select name="status" defaultValue={status} className="rp-input w-auto">
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <select name="role" defaultValue={role} className="rp-input w-auto">
          <option value="all">All Roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
        <button type="submit" className="rp-btn-blue">
          Filter
        </button>
      </form>

      <UsersManagerClient users={users} currentAdminRole={adminUser.role} />
    </div>
  );
}
