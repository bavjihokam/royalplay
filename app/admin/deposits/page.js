import Link from "next/link";
import { ArrowDownToLine } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { DepositsManagerClient } from "@/components/admin/DepositsManagerClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — UPI Deposits" };

export default async function AdminDepositsPage({ searchParams }) {
  const sp = await searchParams;
  const status = sp?.status || "pending";

  const db = await getDb();
  const filter = status === "all" ? {} : { status };
  const [items, pendingCount] = await Promise.all([
    db
      .collection(COLLECTIONS.DEPOSIT_REQUESTS)
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray(),
    db
      .collection(COLLECTIONS.DEPOSIT_REQUESTS)
      .countDocuments({ status: "pending" }),
  ]);

  const tabs = [
    { id: "pending", label: `Pending (${pendingCount})` },
    { id: "approved", label: "Approved" },
    { id: "rejected", label: "Rejected" },
    { id: "all", label: "All" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <ArrowDownToLine className="w-6 h-6 text-rp-green" />
          UPI Deposit Requests
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Verify user-submitted UTR references against your UPI account and credit INR balances atomically.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/admin/deposits?status=${t.id}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 ${
              status === t.id
                ? "bg-rp-green text-[#06140E] border-rp-green"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <DepositsManagerClient requests={serializeDoc(items)} />
    </div>
  );
}
