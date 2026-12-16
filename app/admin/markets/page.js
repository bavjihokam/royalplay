import { Sliders } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { MarketsManagerClient } from "@/components/admin/MarketsManagerClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Prediction Markets" };

export default async function AdminMarketsPage() {
  const db = await getDb();
  const [markets, options, matches] = await Promise.all([
    db
      .collection(COLLECTIONS.PREDICTION_MARKETS)
      .find({})
      .sort({ updatedAt: -1 })
      .limit(80)
      .toArray(),
    db.collection(COLLECTIONS.MARKET_OPTIONS).find({}).toArray(),
    db.collection(COLLECTIONS.MATCHES).find({}).toArray(),
  ]);

  const matchMap = new Map(
    matches.map((m) => [
      String(m._id),
      `${m.teamA?.name || "Team A"} vs ${m.teamB?.name || "Team B"}`,
    ])
  );
  const optsByMarket = new Map();
  for (const o of options) {
    const k = String(o.marketId);
    if (!optsByMarket.has(k)) optsByMarket.set(k, []);
    optsByMarket.get(k).push(o);
  }

  const enriched = markets.map((mk) =>
    serializeDoc({
      ...mk,
      matchTitle: matchMap.get(String(mk.matchId)) || "Match",
      options: optsByMarket.get(String(mk._id)) || [],
    })
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Sliders className="w-6 h-6 text-rp-green" />
          Prediction Markets ({enriched.length})
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Open/close prediction markets and configure live payout multipliers.
        </p>
      </div>
      <MarketsManagerClient markets={enriched} />
    </div>
  );
}
