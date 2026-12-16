import { Coins } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS, TRANSACTION_TYPES } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { VirtualCoinsClient } from "@/components/admin/VirtualCoinsClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Wallet Adjustments" };

export default async function AdminVirtualCoinsPage() {
  const db = await getDb();
  const [users, wallets, adjustments] = await Promise.all([
    db
      .collection(COLLECTIONS.USERS)
      .find({}, { projection: { username: 1, email: 1, role: 1 } })
      .sort({ username: 1 })
      .limit(200)
      .toArray(),
    db.collection(COLLECTIONS.VIRTUAL_WALLETS).find({}).toArray(),
    db
      .collection(COLLECTIONS.VIRTUAL_TRANSACTIONS)
      .find({ type: TRANSACTION_TYPES.ADMIN_ADJUSTMENT })
      .sort({ createdAt: -1 })
      .limit(40)
      .toArray(),
  ]);

  const walletMap = new Map(wallets.map((w) => [String(w.userId), w.balance]));
  const userNameMap = new Map(users.map((u) => [String(u._id), u.username]));

  const enrichedUsers = users.map((u) =>
    serializeDoc({
      ...u,
      balance: walletMap.get(String(u._id)) ?? 0,
    })
  );

  const enrichedAdjustments = adjustments.map((tx) =>
    serializeDoc({
      ...tx,
      username: userNameMap.get(String(tx.userId)) || String(tx.userId),
    })
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Coins className="w-6 h-6 text-rp-green" />
          Admin Wallet Adjustments (INR ₹)
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Issue audited promotional bonuses or manual INR wallet adjustments with mandatory reason tracking.
        </p>
      </div>

      <VirtualCoinsClient
        users={enrichedUsers}
        recentAdjustments={enrichedAdjustments}
      />
    </div>
  );
}
