import Link from "next/link";
import { Ticket } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { formatCoins, formatDateTime } from "@/lib/utils";
import { PredictionStatusBadge } from "@/components/ui/Badges";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Virtual Predictions" };

export default async function AdminPredictionsPage({ searchParams }) {
  const sp = await searchParams;
  const status = sp?.status || "all";

  const db = await getDb();
  const filter = status === "all" ? {} : { status };
  const items = await db
    .collection(COLLECTIONS.PREDICTIONS)
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();

  const preds = serializeDoc(items);
  const tabs = ["all", "pending", "won", "lost", "voided"];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Ticket className="w-6 h-6 text-rp-blue" />
          All Virtual Predictions ({preds.length})
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Inspect user virtual predictions across all sports and settlement statuses.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => (
          <Link
            key={t}
            href={t === "all" ? "/admin/predictions" : `/admin/predictions?status=${t}`}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase border shrink-0 ${
              status === t
                ? "bg-rp-green text-[#06140E] border-rp-green"
                : "bg-rp-surface text-rp-muted border-rp-border hover:text-white"
            }`}
          >
            {t}
          </Link>
        ))}
      </div>

      <div className="rp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Match & Market</th>
                <th className="px-4 py-3">Selection</th>
                <th className="px-4 py-3 text-right">Points</th>
                <th className="px-4 py-3 text-right">Potential Reward</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {preds.map((p) => (
                <tr key={p.id} className="hover:bg-rp-cardHover/40">
                  <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                    {formatDateTime(p.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-bold text-white">{p.username}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{p.matchTitle}</p>
                    <p className="text-[11px] text-rp-muted">{p.marketTitle}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-white font-semibold">{p.optionLabel}</span>{" "}
                    <span className="text-rp-green font-bold">
                      ({Number(p.multiplier).toFixed(2)}x)
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-white">
                    {formatCoins(p.points)} VC
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-rp-green">
                    {formatCoins(p.potentialReward)} VC
                  </td>
                  <td className="px-4 py-3 text-right">
                    <PredictionStatusBadge status={p.status} />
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
