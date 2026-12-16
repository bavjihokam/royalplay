import Link from "next/link";
import { ArrowUpFromLine } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { WithdrawalsManagerClient } from "@/components/admin/WithdrawalsManagerClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Withdrawals" };

export default async function AdminWithdrawalsPage({ searchParams }) {
  const sp = await searchParams;
  const status = sp?.status || "pending";

  const db = await getDb();
  const filter = status === "all" ? {} : { status };
  const [items, pendingCount] = await Promise.all([
    db
      .collection(COLLECTIONS.WITHDRAWAL_REQUESTS)
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray(),
    db
      .collection(COLLECTIONS.WITHDRAWAL_REQUESTS)
      .countDocuments({ status: "pending" }),
  ]);

  const tabs = [
    { id: "pending", label: `Pending (${pendingCount})` },
    { id: "approved", label: "Paid" },
    { id: "rejected", label: "Rejected & Refunded" },
    { id: "all", label: "All" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <ArrowUpFromLine className="w-6 h-6 text-rp-blue" />
          Withdrawal Requests (UPI / Bank)
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Send manual UPI/Bank payouts and confirm with Payout UTR, or reject to refund locked funds atomically.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/admin/withdrawals?status=${t.id}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 ${
              status === t.id
                ? "bg-rp-blue text-white border-rp-blue"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <WithdrawalsManagerClient requests={serializeDoc(items)} />
    </div>
  );
}
