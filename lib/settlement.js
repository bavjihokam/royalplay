import { getDb, withDbTransaction } from "@/lib/mongodb";
import {
  COLLECTIONS, MATCH_STATUS, MARKET_STATUS, PREDICTION_STATUS, TRANSACTION_TYPES, } from "@/models/collections";
import { serializeDoc, toObjectId } from "@/lib/db-utils";
import { roundCoins } from "@/lib/utils";
import { sanitizeText } from "@/lib/validation";
import { creditWallet } from "@/lib/wallet";
import { logAdminAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { emitMatchEvent, emitUserEvent } from "@/lib/realtime";

export async function previewMarketSettlement({
  marketId,
  winningOptionId = null,
  action = "settle",
}) {
  const mkid = toObjectId(marketId);
  if (!mkid) return { ok: false, error: "Invalid market ID." };

  const db = await getDb();
  const market = await db
    .collection(COLLECTIONS.PREDICTION_MARKETS)
    .findOne({ _id: mkid });
  if (!market) return { ok: false, error: "Market not found." };

  const existingSettlement = await db
    .collection(COLLECTIONS.PREDICTION_SETTLEMENTS)
    .findOne({ marketId: mkid });
  if (existingSettlement) {
    return {
      ok: false,
      alreadySettled: true,
      error: "This market has already been settled.",
      settlement: serializeDoc(existingSettlement),
    };
  }

  let winningOption = null;
  if (action === "settle") {
    const oid = toObjectId(winningOptionId);
    if (!oid) {
      return { ok: false, error: "Please select a winning option to preview settlement." };
    }
    winningOption = await db
      .collection(COLLECTIONS.MARKET_OPTIONS)
      .findOne({ _id: oid, marketId: mkid });
    if (!winningOption) {
      return { ok: false, error: "Winning option does not belong to this market." };
    }
  }

  const pendingPredictions = await db
    .collection(COLLECTIONS.PREDICTIONS)
    .find({ marketId: mkid, status: PREDICTION_STATUS.PENDING })
    .toArray();

  let wonCount = 0;
  let lostCount = 0;
  let voidedCount = 0;
  let totalPointsStaked = 0;
  let totalRewardsCredited = 0;
  let totalRefunds = 0;

  for (const p of pendingPredictions) {
    totalPointsStaked = roundCoins(totalPointsStaked + Number(p.points || 0));
    if (action === "void") {
      voidedCount += 1;
      totalRefunds = roundCoins(totalRefunds + Number(p.points || 0));
    } else if (winningOption && String(p.optionId) === String(winningOption._id)) {
      wonCount += 1;
      totalRewardsCredited = roundCoins(
        totalRewardsCredited + Number(p.potentialReward || 0)
      );
    } else {
      lostCount += 1;
    }
  }

  return {
    ok: true,
    preview: {
      marketId: mkid.toString(),
      marketTitle: market.title,
      action,
      winningOption: winningOption ? serializeDoc(winningOption) : null,
      totalPredictions: pendingPredictions.length,
      wonCount,
      lostCount,
      voidedCount,
      totalPointsStaked,
      totalRewardsCredited,
      totalRefunds,
    },
  };
}

export async function settleMarket({
  marketId,
  winningOptionId = null,
  action = "settle",
  adminUser,
  reason = "",
}) {
  const mkid = toObjectId(marketId);
  if (!mkid) return { ok: false, error: "Invalid market ID." };
  if (action !== "settle" && action !== "void") {
    return { ok: false, error: "Invalid settlement action." };
  }

  const cleanReason = sanitizeText(reason || `Market ${action} confirmed by admin`, 300);

  try {
    const notificationsToSend = [];
    const walletUpdates = [];
    let matchIdStr = null;

    const settlementSummary = await withDbTransaction(async (db, session) => {
      const sOpts = session ? { session } : {};

      const market = await db
        .collection(COLLECTIONS.PREDICTION_MARKETS)
        .findOne({ _id: mkid }, sOpts);
      if (!market) throw new Error("MARKET_NOT_FOUND");
      matchIdStr = market.matchId.toString();

      let winningOption = null;
      if (action === "settle") {
        const oid = toObjectId(winningOptionId);
        if (!oid) throw new Error("WINNING_OPTION_REQUIRED");
        winningOption = await db
          .collection(COLLECTIONS.MARKET_OPTIONS)
          .findOne({ _id: oid, marketId: mkid }, sOpts);
        if (!winningOption) throw new Error("WINNING_OPTION_INVALID");
      }

      const now = new Date();
      // Idempotency lock: unique index on prediction_settlements.marketId guarantees once-only settlement
      const settlementDoc = {
        marketId: mkid,
        matchId: market.matchId,
        marketTitle: market.title,
        action,
        winningOptionId: winningOption ? winningOption._id : null,
        winningOptionLabel: winningOption ? winningOption.label : "Voided (Refunded)",
        settledBy: toObjectId(adminUser?.id) || null,
        settledByUsername: adminUser?.username || "admin",
        reason: cleanReason,
        totalPredictions: 0,
        wonCount: 0,
        lostCount: 0,
        voidedCount: 0,
        totalPointsStaked: 0,
        totalRewardsCredited: 0,
        totalRefunds: 0,
        createdAt: now,
      };

      const insertRes = await db
        .collection(COLLECTIONS.PREDICTION_SETTLEMENTS)
        .insertOne(settlementDoc, sOpts);
      const settlementId = insertRes.insertedId;

      await db.collection(COLLECTIONS.PREDICTION_MARKETS).updateOne(
        { _id: mkid },
        {
          $set: {
            status: action === "void" ? MARKET_STATUS.VOIDED : MARKET_STATUS.SETTLED,
            winningOptionId: winningOption ? winningOption._id : null,
            closedAt: market.closedAt || now,
            settledAt: now,
            updatedAt: now,
          },
        },
        sOpts
      );

      if (winningOption) {
        await db
          .collection(COLLECTIONS.MARKET_OPTIONS)
          .updateMany({ marketId: mkid }, { $set: { isWinner: false } }, sOpts);
        await db
          .collection(COLLECTIONS.MARKET_OPTIONS)
          .updateOne({ _id: winningOption._id }, { $set: { isWinner: true } }, sOpts);
      }

      const pendingPredictions = await db
        .collection(COLLECTIONS.PREDICTIONS)
        .find({ marketId: mkid, status: PREDICTION_STATUS.PENDING }, sOpts)
        .toArray();

      let wonCount = 0;
      let lostCount = 0;
      let voidedCount = 0;
      let totalPointsStaked = 0;
      let totalRewardsCredited = 0;
      let totalRefunds = 0;

      for (const pred of pendingPredictions) {
        const isVoid = action === "void";
        const isWin =
          !isVoid &&
          winningOption &&
          String(pred.optionId) === String(winningOption._id);

        const nextStatus = isVoid
          ? PREDICTION_STATUS.VOIDED
          : isWin
          ? PREDICTION_STATUS.WON
          : PREDICTION_STATUS.LOST;

        const flipRes = await db.collection(COLLECTIONS.PREDICTIONS).updateOne(
          { _id: pred._id, status: PREDICTION_STATUS.PENDING },
          {
            $set: {
              status: nextStatus,
              settledAt: now,
              settlementId,
              updatedAt: now,
            },
          },
          sOpts
        );

        // Guard against double settlement on individual prediction row
        if (flipRes.modifiedCount !== 1) continue;

        const pts = Number(pred.points || 0);
        totalPointsStaked = roundCoins(totalPointsStaked + pts);

        if (nextStatus === PREDICTION_STATUS.WON) {
          wonCount += 1;
          const reward = roundCoins(pred.potentialReward);
          totalRewardsCredited = roundCoins(totalRewardsCredited + reward);
          const creditRes = await creditWallet({
            db,
            session,
            userId: pred.userId,
            amount: reward,
            type: TRANSACTION_TYPES.PREDICTION_REWARD,
            reason: `Prediction payout won: ${pred.matchTitle} (${pred.marketTitle}: ${pred.optionLabel})`,
            referenceType: "prediction_settlement",
            referenceId: pred._id.toString(),
            performedBy: adminUser?.id,
            idempotencyKey: `settlement:${pred._id.toString()}`,
          });
          walletUpdates.push({
            userId: pred.userId.toString(),
            balance: creditRes.wallet.balance,
          });
          notificationsToSend.push({
            userId: pred.userId,
            type: "prediction_reward",
            title: "Prediction Won!",
            message: `You won +₹${reward} on ${pred.matchTitle} (${pred.marketTitle}: ${pred.optionLabel}).`,
            link: "/my-predictions",
          });
        } else if (nextStatus === PREDICTION_STATUS.VOIDED) {
          voidedCount += 1;
          totalRefunds = roundCoins(totalRefunds + pts);
          const refundRes = await creditWallet({
            db,
            session,
            userId: pred.userId,
            amount: pts,
            type: TRANSACTION_TYPES.PREDICTION_REFUND,
            reason: `Prediction refund (market voided): ${pred.matchTitle} (${pred.marketTitle})`,
            referenceType: "prediction_settlement",
            referenceId: pred._id.toString(),
            performedBy: adminUser?.id,
            idempotencyKey: `settlement:${pred._id.toString()}`,
          });
          walletUpdates.push({
            userId: pred.userId.toString(),
            balance: refundRes.wallet.balance,
          });
          notificationsToSend.push({
            userId: pred.userId,
            type: "prediction_result",
            title: "Prediction Voided & Refunded",
            message: `₹${pts} was refunded to your INR wallet for ${pred.matchTitle} (${pred.marketTitle}).`,
            link: "/wallet",
          });
        } else {
          lostCount += 1;
          notificationsToSend.push({
            userId: pred.userId,
            type: "prediction_result",
            title: "Prediction Settled",
            message: `${pred.matchTitle} (${pred.marketTitle}) settled. Winning option: ${winningOption.label}.`,
            link: "/my-predictions",
          });
        }
      }

      const totals = {
        totalPredictions: pendingPredictions.length,
        wonCount,
        lostCount,
        voidedCount,
        totalPointsStaked,
        totalRewardsCredited,
        totalRefunds,
      };

      await db
        .collection(COLLECTIONS.PREDICTION_SETTLEMENTS)
        .updateOne({ _id: settlementId }, { $set: totals }, sOpts);

      await logAdminAction({
        adminUser,
        action: action === "void" ? "market.void_and_refund" : "market.settle",
        targetType: "prediction_market",
        targetId: mkid.toString(),
        reason: cleanReason,
        after: {
          matchId: matchIdStr,
          winningOption: winningOption ? winningOption.label : null,
          ...totals,
        },
        session,
      });

      return { _id: settlementId, ...settlementDoc, ...totals };
    });

    // Dispatch post-commit notifications & realtime events
    await Promise.all(notificationsToSend.map((n) => createNotification(n)));
    for (const wu of walletUpdates) {
      emitUserEvent(wu.userId, "wallet:updated", { balance: wu.balance });
    }
    if (matchIdStr) {
      emitMatchEvent(matchIdStr, "market:settled", {
        matchId: matchIdStr,
        marketId: mkid.toString(),
        action,
      });
    }

    return { ok: true, settlement: serializeDoc(settlementSummary) };
  } catch (err) {
    if (err?.code === 11000) {
      return {
        ok: false,
        alreadySettled: true,
        error: "This market has already been settled. Duplicate settlement blocked.",
      };
    }
    if (err?.message === "MARKET_NOT_FOUND") {
      return { ok: false, error: "Prediction market not found." };
    }
    if (err?.message === "WINNING_OPTION_REQUIRED" || err?.message === "WINNING_OPTION_INVALID") {
      return { ok: false, error: "Valid winning option is required to settle." };
    }
    console.error("[settleMarket error]", err);
    return { ok: false, error: "Settlement failed safely with no partial rewards." };
  }
}

export async function cancelMatchAndVoidAllMarkets({ matchId, adminUser, reason = "" }) {
  const mid = toObjectId(matchId);
  if (!mid) return { ok: false, error: "Invalid match ID." };

  const db = await getDb();
  const match = await db.collection(COLLECTIONS.MATCHES).findOne({ _id: mid });
  if (!match) return { ok: false, error: "Match not found." };

  const cleanReason = sanitizeText(reason || "Match cancelled by administrator", 300);

  await db.collection(COLLECTIONS.MATCHES).updateOne(
    { _id: mid },
    {
      $set: {
        status: MATCH_STATUS.CANCELLED,
        marketsOpen: false,
        lastUpdatedAt: new Date(),
        updatedAt: new Date(),
      },
    }
  );

  const openMarkets = await db
    .collection(COLLECTIONS.PREDICTION_MARKETS)
    .find({
      matchId: mid,
      status: { $in: [MARKET_STATUS.OPEN, MARKET_STATUS.CLOSED] },
    })
    .toArray();

  const settlements = [];
  for (const m of openMarkets) {
    const res = await settleMarket({
      marketId: m._id.toString(),
      action: "void",
      adminUser,
      reason: cleanReason,
    });
    if (res.ok) settlements.push(res.settlement);
  }

  await logAdminAction({
    adminUser,
    action: "match.cancel_and_void",
    targetType: "match",
    targetId: mid.toString(),
    reason: cleanReason,
    before: { status: match.status },
    after: { status: MATCH_STATUS.CANCELLED, voidedMarkets: settlements.length },
  });

  emitMatchEvent(mid.toString(), "match:updated", {
    matchId: mid.toString(),
    status: MATCH_STATUS.CANCELLED,
    marketsOpen: false,
  });

  return { ok: true, voidedMarkets: settlements.length, settlements };
}
