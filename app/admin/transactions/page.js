import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { formatCoins, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Virtual Ledger" };

const TYPES = [
  "all",
  "welcome_bonus",
  "prediction_entry",
  "prediction_reward",
  "prediction_refund",
  "admin_adjustment",
];

export default async function AdminTransactionsPage({ searchParams }) {
  const sp = await searchParams;
  const type = sp?.type || "all";

  const db = await getDb();
  const filter = type === "all" ? {} : { type };

  const [txs, users] = await Promise.all([
    db
      .collection(COLLECTIONS.VIRTUAL_TRANSACTIONS)
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(120)
      .toArray(),
    db
      .collection(COLLECTIONS.USERS)
      .find({}, { projection: { username: 1 } })
      .toArray(),
  ]);

  const userMap = new Map(users.map((u) => [String(u._id), u.username]));
  const items = txs.map((t) =>
    serializeDoc({ ...t, username: userMap.get(String(t.userId)) || "user" })
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <ReceiptText className="w-6 h-6 text-rp-blue" />
          Platform Virtual Transaction Ledger ({items.length})
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Read-only immutable ledger across all RoyalPlay virtual wallets.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {TYPES.map((t) => (
          <Link
            key={t}
            href={t === "all" ? "/admin/transactions" : `/admin/transactions?type=${t}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 ${
              type === t
                ? "bg-rp-green text-[#06140E] border-rp-green"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {t.replace(/_/g, " ").toUpperCase()}
          </Link>
        ))}
      </div>

      <div className="rp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3 text-right">Before</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {items.map((tx) => (
                <tr key={tx.id} className="hover:bg-rp-cardHover/40">
                  <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                    {formatDateTime(tx.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-bold text-white">{tx.username}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="rounded-lg bg-rp-bg border border-rp-border px-2 py-0.5 text-[10px] font-bold uppercase">
                      {tx.type.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-200 max-w-md truncate">
                    {tx.reason}
                  </td>
                  <td className="px-4 py-3 text-right text-rp-muted">
                    {formatCoins(tx.balanceBefore)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-extrabold whitespace-nowrap ${
                      tx.amount >= 0 ? "text-rp-green" : "text-rp-red"
                    }`}
                  >
                    {tx.amount >= 0 ? "+" : ""}
                    {formatCoins(tx.amount)} VC
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-white">
                    {formatCoins(tx.balanceAfter)} VC
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
