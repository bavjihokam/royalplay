import { CheckCircle2 } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS, MARKET_STATUS, PREDICTION_STATUS } from "@/models/collections";
import { toObjectId, serializeDoc } from "@/lib/db-utils";
import { ResultsSettlementClient } from "@/components/admin/ResultsSettlementClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Results & Settlement" };

export default async function AdminResultsPage({ searchParams }) {
  const sp = await searchParams;
  const matchFilterId = sp?.matchId ? toObjectId(sp.matchId) : null;

  const db = await getDb();
  const marketQuery = {
    status: { $in: [MARKET_STATUS.OPEN, MARKET_STATUS.CLOSED] },
    ...(matchFilterId ? { matchId: matchFilterId } : {}),
  };

  const [markets, options, matches, pendingAgg, settlements] = await Promise.all([
    db
      .collection(COLLECTIONS.PREDICTION_MARKETS)
      .find(marketQuery)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray(),
    db.collection(COLLECTIONS.MARKET_OPTIONS).find({}).toArray(),
    db.collection(COLLECTIONS.MATCHES).find({}).toArray(),
    db
      .collection(COLLECTIONS.PREDICTIONS)
      .aggregate([
        { $match: { status: PREDICTION_STATUS.PENDING } },
        { $group: { _id: "$marketId", count: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection(COLLECTIONS.PREDICTION_SETTLEMENTS)
      .find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray(),
  ]);

  const matchMap = new Map(matches.map((m) => [String(m._id), m]));
  const pendingMap = new Map(pendingAgg.map((p) => [String(p._id), p.count]));
  const optsMap = new Map();
  for (const o of options) {
    const k = String(o.marketId);
    if (!optsMap.has(k)) optsMap.set(k, []);
    optsMap.get(k).push(o);
  }

  const unsettledMarkets = markets.map((mk) => {
    const match = matchMap.get(String(mk.matchId));
    return serializeDoc({
      ...mk,
      matchTitle: match
        ? `${match.teamA?.name} vs ${match.teamB?.name}`
        : "Match",
      matchStatus: match?.status || "unknown",
      matchScore: match
        ? `${match.score?.teamA ?? 0} - ${match.score?.teamB ?? 0}`
        : "0 - 0",
      pendingCount: pendingMap.get(String(mk._id)) || 0,
      options: optsMap.get(String(mk._id)) || [],
    });
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <CheckCircle2 className="w-6 h-6 text-rp-green" />
          Match Results & Settlement Engine
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Preview virtual rewards before confirming idempotent market settlements or voiding refunds.
        </p>
      </div>

      <ResultsSettlementClient
        unsettledMarkets={unsettledMarkets}
        settlements={serializeDoc(settlements)}
      />
    </div>
  );
}
