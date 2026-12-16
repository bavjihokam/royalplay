import { getDb } from "@/lib/mongodb";
import {
  COLLECTIONS, MATCH_STATUS, PREDICTION_STATUS, USER_STATUS, ensureIndexes, } from "@/models/collections";
import { toObjectId, serializeDoc } from "@/lib/db-utils";
import { roundCoins } from "@/lib/utils";

export async function getSportsWithCounts() {
  const db = await getDb();
  await ensureIndexes(db);

  const [sports, counts] = await Promise.all([
    db
      .collection(COLLECTIONS.SPORTS)
      .find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .toArray(),
    db
      .collection(COLLECTIONS.MATCHES)
      .aggregate([
        {
          $match: {
            status: { $in: [MATCH_STATUS.LIVE, MATCH_STATUS.UPCOMING] },
          },
        },
        {
          $group: {
            _id: "$sportSlug",
            liveCount: {
              $sum: { $cond: [{ $eq: ["$status", MATCH_STATUS.LIVE] }, 1, 0] },
            },
            upcomingCount: {
              $sum: { $cond: [{ $eq: ["$status", MATCH_STATUS.UPCOMING] }, 1, 0] },
            },
            totalActive: { $sum: 1 },
          },
        },
      ])
      .toArray(),
  ]);

  const countMap = new Map(counts.map((c) => [c._id, c]));
  return sports.map((s) => {
    const c = countMap.get(s.slug) || {
      liveCount: 0,
      upcomingCount: 0,
      totalActive: 0,
    };
    return serializeDoc({
      ...s,
      liveCount: c.liveCount,
      upcomingCount: c.upcomingCount,
      totalActive: c.totalActive,
    });
  });
}

async function attachMarketsToMatches(db, matches, { onlyPrimary = false } = {}) {
  if (!matches || matches.length === 0) return [];
  const matchIds = matches.map((m) => m._id);

  const [markets, options] = await Promise.all([
    db
      .collection(COLLECTIONS.PREDICTION_MARKETS)
      .find({ matchId: { $in: matchIds } })
      .sort({ sortOrder: 1, createdAt: 1 })
      .toArray(),
    db
      .collection(COLLECTIONS.MARKET_OPTIONS)
      .find({ matchId: { $in: matchIds } })
      .sort({ sortOrder: 1, createdAt: 1 })
      .toArray(),
  ]);

  const optionsByMarket = new Map();
  for (const opt of options) {
    const key = String(opt.marketId);
    if (!optionsByMarket.has(key)) optionsByMarket.set(key, []);
    optionsByMarket.get(key).push(opt);
  }

  const marketsByMatch = new Map();
  for (const mk of markets) {
    const key = String(mk.matchId);
    if (!marketsByMatch.has(key)) marketsByMatch.set(key, []);
    marketsByMatch.get(key).push({
      ...mk,
      options: optionsByMarket.get(String(mk._id)) || [],
    });
  }

  return matches.map((m) => {
    const allMarkets = marketsByMatch.get(String(m._id)) || [];
    const selectedMarkets = onlyPrimary ? allMarkets.slice(0, 1) : allMarkets;
    return serializeDoc({
      ...m,
      marketCount: allMarkets.length,
      markets: selectedMarkets,
    });
  });
}

export async function getMatches({
  sportSlug = null,
  status = null,
  statuses = null,
  featured = null,
  search = "",
  page = 1,
  limit = 20,
  onlyPrimaryMarket = true,
} = {}) {
  const db = await getDb();
  await ensureIndexes(db);

  const filter = {};
  if (sportSlug && sportSlug !== "all") filter.sportSlug = sportSlug;
  if (status) filter.status = status;
  if (Array.isArray(statuses) && statuses.length > 0) {
    filter.status = { $in: statuses };
  }
  if (featured === true) filter.isFeatured = true;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { "teamA.name": regex },
      { "teamB.name": regex },
      { leagueName: regex },
      { sportName: regex },
    ];
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(60, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const sortOrder =
    status === MATCH_STATUS.COMPLETED || status === MATCH_STATUS.CANCELLED
      ? { updatedAt: -1, startTime: -1 }
      : { startTime: 1, createdAt: -1 };

  const [total, rawMatches] = await Promise.all([
    db.collection(COLLECTIONS.MATCHES).countDocuments(filter),
    db
      .collection(COLLECTIONS.MATCHES)
      .find(filter)
      .sort(sortOrder)
      .skip(skip)
      .limit(safeLimit)
      .toArray(),
  ]);

  const items = await attachMarketsToMatches(db, rawMatches, {
    onlyPrimary: onlyPrimaryMarket,
  });

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function getMatchDetail(matchId) {
  const mid = toObjectId(matchId);
  if (!mid) return null;

  const db = await getDb();
  const match = await db.collection(COLLECTIONS.MATCHES).findOne({ _id: mid });
  if (!match) return null;

  const [enriched] = await attachMarketsToMatches(db, [match], {
    onlyPrimary: false,
  });

  const settlements = await db
    .collection(COLLECTIONS.PREDICTION_SETTLEMENTS)
    .find({ matchId: mid })
    .sort({ createdAt: -1 })
    .toArray();

  const totalPredictions = await db
    .collection(COLLECTIONS.PREDICTIONS)
    .countDocuments({ matchId: mid });

  return {
    ...enriched,
    totalPredictions,
    settlements: serializeDoc(settlements),
  };
}

export async function getActiveAnnouncements(limit = 6) {
  const db = await getDb();
  const now = new Date();
  const list = await db
    .collection(COLLECTIONS.ANNOUNCEMENTS)
    .find({
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
    .sort({ priority: -1, createdAt: -1 })
    .limit(limit)
    .toArray();
  return serializeDoc(list);
}

export async function getLeaderboard(period = "all", limit = 25) {
  const db = await getDb();
  const now = Date.now();
  let since = null;
  if (period === "daily") since = new Date(now - 24 * 60 * 60 * 1000);
  else if (period === "weekly") since = new Date(now - 7 * 24 * 60 * 60 * 1000);
  else if (period === "monthly") since = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const matchStage = since ? { createdAt: { $gte: since } } : {};

  const rows = await db
    .collection(COLLECTIONS.PREDICTIONS)
    .aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$userId",
          totalPredictions: { $sum: 1 },
          wonPredictions: {
            $sum: { $cond: [{ $eq: ["$status", PREDICTION_STATUS.WON] }, 1, 0] },
          },
          settledPredictions: {
            $sum: {
              $cond: [
                { $in: ["$status", [PREDICTION_STATUS.WON, PREDICTION_STATUS.LOST]] },
                1,
                0,
              ],
            },
          },
          totalPointsStaked: { $sum: "$points" },
          totalRewards: {
            $sum: {
              $cond: [
                { $eq: ["$status", PREDICTION_STATUS.WON] },
                "$potentialReward",
                0,
              ],
            },
          },
          netScore: {
            $sum: {
              $switch: {
                branches: [
                  {
                    case: { $eq: ["$status", PREDICTION_STATUS.WON] },
                    then: "$netResult",
                  },
                  {
                    case: { $eq: ["$status", PREDICTION_STATUS.LOST] },
                    then: { $multiply: ["$points", -1] },
                  },
                ],
                default: 0,
              },
            },
          },
        },
      },
      {
        $lookup: {
          from: COLLECTIONS.USERS,
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: { "user.status": USER_STATUS.ACTIVE } },
      {
        $lookup: {
          from: COLLECTIONS.VIRTUAL_WALLETS,
          localField: "_id",
          foreignField: "userId",
          as: "wallet",
        },
      },
      {
        $addFields: {
          accuracy: {
            $cond: [
              { $gt: ["$settledPredictions", 0] },
              {
                $round: [
                  {
                    $multiply: [
                      { $divide: ["$wonPredictions", "$settledPredictions"] },
                      100,
                    ],
                  },
                  1,
                ],
              },
              0,
            ],
          },
          entertainmentScore: {
            $add: [
              { $multiply: ["$wonPredictions", 120] },
              { $max: [0, "$netScore"] },
              { $multiply: ["$totalPredictions", 10] },
            ],
          },
        },
      },
      { $sort: { entertainmentScore: -1, wonPredictions: -1, accuracy: -1 } },
      { $limit: limit },
      {
        $project: {
          userId: "$_id",
          username: "$user.username",
          avatar: "$user.avatar",
          role: "$user.role",
          totalPredictions: 1,
          wonPredictions: 1,
          settledPredictions: 1,
          accuracy: 1,
          totalRewards: { $round: ["$totalRewards", 2] },
          netScore: { $round: ["$netScore", 2] },
          entertainmentScore: { $round: ["$entertainmentScore", 0] },
          walletBalance: {
            $ifNull: [{ $arrayElemAt: ["$wallet.balance", 0] }, 0],
          },
        },
      },
    ])
    .toArray();

  return rows.map((r, idx) => serializeDoc({ rank: idx + 1, ...r }));
}

export async function getUserPredictionStats(userId) {
  const uid = toObjectId(userId);
  if (!uid) {
    return {
      totalPredictions: 0,
      wonPredictions: 0,
      lostPredictions: 0,
      pendingPredictions: 0,
      voidedPredictions: 0,
      accuracy: 0,
      totalRewards: 0,
    };
  }
  const db = await getDb();
  const [agg] = await db
    .collection(COLLECTIONS.PREDICTIONS)
    .aggregate([
      { $match: { userId: uid } },
      {
        $group: {
          _id: null,
          totalPredictions: { $sum: 1 },
          wonPredictions: {
            $sum: { $cond: [{ $eq: ["$status", PREDICTION_STATUS.WON] }, 1, 0] },
          },
          lostPredictions: {
            $sum: { $cond: [{ $eq: ["$status", PREDICTION_STATUS.LOST] }, 1, 0] },
          },
          pendingPredictions: {
            $sum: { $cond: [{ $eq: ["$status", PREDICTION_STATUS.PENDING] }, 1, 0] },
          },
          voidedPredictions: {
            $sum: { $cond: [{ $eq: ["$status", PREDICTION_STATUS.VOIDED] }, 1, 0] },
          },
          totalRewards: {
            $sum: {
              $cond: [
                { $eq: ["$status", PREDICTION_STATUS.WON] },
                "$potentialReward",
                0,
              ],
            },
          },
        },
      },
    ])
    .toArray();

  if (!agg) {
    return {
      totalPredictions: 0,
      wonPredictions: 0,
      lostPredictions: 0,
      pendingPredictions: 0,
      voidedPredictions: 0,
      accuracy: 0,
      totalRewards: 0,
    };
  }

  const settled = agg.wonPredictions + agg.lostPredictions;
  const accuracy =
    settled > 0 ? Math.round((agg.wonPredictions / settled) * 1000) / 10 : 0;

  return {
    totalPredictions: agg.totalPredictions,
    wonPredictions: agg.wonPredictions,
    lostPredictions: agg.lostPredictions,
    pendingPredictions: agg.pendingPredictions,
    voidedPredictions: agg.voidedPredictions,
    accuracy,
    totalRewards: roundCoins(agg.totalRewards),
  };
}

export async function getUserPredictions(userId, { status = "all", matchId = null, page = 1, limit = 25 } = {}) {
  const uid = toObjectId(userId);
  if (!uid) return { items: [], total: 0, page: 1, totalPages: 1 };

  const db = await getDb();
  const filter = { userId: uid };
  if (status && status !== "all") filter.status = status;
  if (matchId && toObjectId(matchId)) filter.matchId = toObjectId(matchId);

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));

  const [total, items] = await Promise.all([
    db.collection(COLLECTIONS.PREDICTIONS).countDocuments(filter),
    db
      .collection(COLLECTIONS.PREDICTIONS)
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .toArray(),
  ]);

  return {
    items: serializeDoc(items),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function getUserTransactions(userId, { type = "all", page = 1, limit = 25 } = {}) {
  const uid = toObjectId(userId);
  if (!uid) return { items: [], total: 0, page: 1, totalPages: 1 };

  const db = await getDb();
  const filter = { userId: uid };
  if (type && type !== "all") filter.type = type;

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));

  const [total, items] = await Promise.all([
    db.collection(COLLECTIONS.VIRTUAL_TRANSACTIONS).countDocuments(filter),
    db
      .collection(COLLECTIONS.VIRTUAL_TRANSACTIONS)
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .toArray(),
  ]);

  return {
    items: serializeDoc(items),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function getUserNotifications(userId, { unreadOnly = false, limit = 50 } = {}) {
  const uid = toObjectId(userId);
  if (!uid) return [];
  const db = await getDb();
  const filter = { userId: uid };
  if (unreadOnly) filter.isRead = false;
  const items = await db
    .collection(COLLECTIONS.NOTIFICATIONS)
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
  return serializeDoc(items);
}

export async function getAdminDashboardAnalytics() {
  const db = await getDb();
  await ensureIndexes(db);

  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    matchStatusCounts,
    predictionStatusCounts,
    walletAgg,
    predictionsBySport,
    recentPredictions,
    recentLogs,
    recentSettlements,
    pendingDeposits,
    pendingWithdrawals,
  ] = await Promise.all([
    db.collection(COLLECTIONS.USERS).countDocuments({}),
    db.collection(COLLECTIONS.USERS).countDocuments({ status: USER_STATUS.ACTIVE }),
    db.collection(COLLECTIONS.USERS).countDocuments({ status: USER_STATUS.SUSPENDED }),
    db
      .collection(COLLECTIONS.MATCHES)
      .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
      .toArray(),
    db
      .collection(COLLECTIONS.PREDICTIONS)
      .aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            points: { $sum: "$points" },
            rewards: { $sum: "$potentialReward" },
          },
        },
      ])
      .toArray(),
    db
      .collection(COLLECTIONS.VIRTUAL_WALLETS)
      .aggregate([
        {
          $group: {
            _id: null,
            coinsInCirculation: { $sum: "$balance" },
            lockedBalance: { $sum: { $ifNull: ["$lockedBalance", 0] } },
            totalDeposited: { $sum: { $ifNull: ["$totalDeposited", 0] } },
            totalWithdrawn: { $sum: { $ifNull: ["$totalWithdrawn", 0] } },
            totalEarned: { $sum: "$totalEarned" },
            totalUsed: { $sum: "$totalUsed" },
            totalRewards: { $sum: "$totalRewards" },
          },
        },
      ])
      .toArray(),
    db
      .collection(COLLECTIONS.PREDICTIONS)
      .aggregate([
        {
          $group: {
            _id: "$sportSlug",
            predictions: { $sum: 1 },
            staked: { $sum: "$points" },
          },
        },
        { $sort: { predictions: -1 } },
      ])
      .toArray(),
    db
      .collection(COLLECTIONS.PREDICTIONS)
      .find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .toArray(),
    db
      .collection(COLLECTIONS.ADMIN_LOGS)
      .find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .toArray(),
    db
      .collection(COLLECTIONS.PREDICTION_SETTLEMENTS)
      .find({})
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray(),
    db
      .collection(COLLECTIONS.DEPOSIT_REQUESTS)
      .countDocuments({ status: "pending" }),
    db
      .collection(COLLECTIONS.WITHDRAWAL_REQUESTS)
      .countDocuments({ status: "pending" }),
  ]);

  const matchMap = Object.fromEntries(matchStatusCounts.map((m) => [m._id, m.count]));
  const predMap = Object.fromEntries(predictionStatusCounts.map((p) => [p._id, p]));
  const walletTotals = walletAgg[0] || {
    coinsInCirculation: 0,
    totalEarned: 0,
    totalUsed: 0,
    totalRewards: 0,
  };

  const totalMatches = Object.values(matchMap).reduce((a, b) => a + b, 0);
  const totalPredictions = predictionStatusCounts.reduce((a, b) => a + b.count, 0);

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      suspended: suspendedUsers,
    },
    matches: {
      total: totalMatches,
      live: matchMap[MATCH_STATUS.LIVE] || 0,
      upcoming: matchMap[MATCH_STATUS.UPCOMING] || 0,
      paused: matchMap[MATCH_STATUS.PAUSED] || 0,
      completed: matchMap[MATCH_STATUS.COMPLETED] || 0,
      cancelled: matchMap[MATCH_STATUS.CANCELLED] || 0,
    },
    predictions: {
      total: totalPredictions,
      pending: predMap[PREDICTION_STATUS.PENDING]?.count || 0,
      won: predMap[PREDICTION_STATUS.WON]?.count || 0,
      lost: predMap[PREDICTION_STATUS.LOST]?.count || 0,
      voided: predMap[PREDICTION_STATUS.VOIDED]?.count || 0,
    },
    economy: {
      coinsInCirculation: roundCoins(walletTotals.coinsInCirculation),
      lockedBalance: roundCoins(walletTotals.lockedBalance || 0),
      totalDeposited: roundCoins(walletTotals.totalDeposited || 0),
      totalWithdrawn: roundCoins(walletTotals.totalWithdrawn || 0),
      totalEarned: roundCoins(walletTotals.totalEarned),
      totalUsed: roundCoins(walletTotals.totalUsed),
      totalRewards: roundCoins(walletTotals.totalRewards),
    },
    payments: {
      pendingDeposits: pendingDeposits || 0,
      pendingWithdrawals: pendingWithdrawals || 0,
    },
    charts: {
      predictionsBySport: predictionsBySport.map((row) => ({
        sport: (row._id || "other").toUpperCase(),
        predictions: row.predictions,
        staked: roundCoins(row.staked),
      })),
      predictionOutcomes: [
        { name: "Pending", value: predMap[PREDICTION_STATUS.PENDING]?.count || 0, fill: "#2775E8" },
        { name: "Won", value: predMap[PREDICTION_STATUS.WON]?.count || 0, fill: "#18B978" },
        { name: "Lost", value: predMap[PREDICTION_STATUS.LOST]?.count || 0, fill: "#EF4444" },
        { name: "Voided", value: predMap[PREDICTION_STATUS.VOIDED]?.count || 0, fill: "#F5A623" },
      ],
    },
    recentPredictions: serializeDoc(recentPredictions),
    recentLogs: serializeDoc(recentLogs),
    recentSettlements: serializeDoc(recentSettlements),
  };
}
