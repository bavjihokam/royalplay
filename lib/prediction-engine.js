import crypto from "crypto";
import { withDbTransaction } from "@/lib/mongodb";
import {
  COLLECTIONS, MATCH_STATUS, MARKET_STATUS, PREDICTION_STATUS, TRANSACTION_TYPES, } from "@/models/collections";
import { serializeDoc, toObjectId } from "@/lib/db-utils";
import { calculatePotentialReward, calculateNetResult } from "@/lib/utils";
import { validatePoints, sanitizeText } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAppSettings } from "@/lib/settings";
import { debitWallet } from "@/lib/wallet";
import { emitUserEvent } from "@/lib/realtime";

export async function placeVirtualPrediction({
  user,
  matchId,
  marketId,
  optionId,
  points,
  idempotencyKey = "",
}) {
  if (!user || !user.id) {
    return { ok: false, error: "Please log in to submit virtual predictions." };
  }

  const rl = checkRateLimit(`predict:${user.id}`, { limit: 25, windowMs: 60_000 });
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many prediction requests. Please wait ${rl.retryAfterSec}s.`,
    };
  }

  const settings = await getAppSettings();
  if (settings.maintenanceMode) {
    return {
      ok: false,
      error: "Predictions are temporarily paused during maintenance.",
    };
  }

  const uid = toObjectId(user.id);
  const mid = toObjectId(matchId);
  const mkid = toObjectId(marketId);
  const oid = toObjectId(optionId);

  if (!uid || !mid || !mkid || !oid) {
    return { ok: false, error: "Invalid match, market, or prediction option." };
  }

  const ptsCheck = validatePoints(
    points,
    settings.minPredictionPoints || 10,
    settings.maxPredictionPoints || 5000
  );
  if (!ptsCheck.ok) return ptsCheck;
  const cleanPoints = ptsCheck.value;

  const cleanKey = sanitizeText(idempotencyKey, 120);
  const effectiveKey =
    cleanKey ||
    `pred_${user.id}_${mkid.toString()}_${oid.toString()}_${cleanPoints}_${crypto
      .randomBytes(6)
      .toString("hex")}`;

  try {
    const result = await withDbTransaction(async (db, session) => {
      const sOpts = session ? { session } : {};

      if (cleanKey) {
        const existing = await db
          .collection(COLLECTIONS.PREDICTIONS)
          .findOne({ idempotencyKey: cleanKey }, sOpts);
        if (existing) {
          return {
            duplicate: true,
            prediction: existing,
            newBalance: null,
          };
        }
      }

      // Guard against identical accidental double-submit within 4 seconds
      const fourSecAgo = new Date(Date.now() - 4000);
      const recentDup = await db.collection(COLLECTIONS.PREDICTIONS).findOne(
        {
          userId: uid,
          marketId: mkid,
          optionId: oid,
          points: cleanPoints,
          createdAt: { $gte: fourSecAgo },
        },
        sOpts
      );
      if (recentDup) {
        throw new Error("DUPLICATE_SUBMISSION");
      }

      const match = await db
        .collection(COLLECTIONS.MATCHES)
        .findOne({ _id: mid }, sOpts);
      if (!match) {
        throw new Error("MATCH_NOT_FOUND");
      }

      if (
        match.status !== MATCH_STATUS.UPCOMING &&
        match.status !== MATCH_STATUS.LIVE
      ) {
        throw new Error(`MATCH_NOT_OPEN:${match.status}`);
      }

      if (match.marketsOpen === false) {
        throw new Error("MATCH_MARKETS_CLOSED");
      }

      const market = await db
        .collection(COLLECTIONS.PREDICTION_MARKETS)
        .findOne({ _id: mkid, matchId: mid }, sOpts);
      if (!market) {
        throw new Error("MARKET_NOT_FOUND");
      }
      if (market.status !== MARKET_STATUS.OPEN) {
        throw new Error("MARKET_CLOSED");
      }

      const option = await db
        .collection(COLLECTIONS.MARKET_OPTIONS)
        .findOne({ _id: oid, marketId: mkid, matchId: mid }, sOpts);
      if (!option) {
        throw new Error("OPTION_NOT_FOUND");
      }

      const multiplier = Number(option.multiplier);
      const potentialReward = calculatePotentialReward(cleanPoints, multiplier);
      const netResult = calculateNetResult(potentialReward, cleanPoints);

      const debit = await debitWallet({
        db,
        session,
        userId: uid,
        amount: cleanPoints,
        type: TRANSACTION_TYPES.PREDICTION_ENTRY,
        reason: `Virtual prediction: ${match.teamA?.name || "Team A"} vs ${match.teamB?.name || "Team B"} — ${market.title}: ${option.label}`,
        referenceType: "prediction",
        referenceId: effectiveKey,
        performedBy: uid,
        idempotencyKey: `entry:${effectiveKey}`,
      });

      if (debit.insufficientBalance) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const now = new Date();
      const predDoc = {
        userId: uid,
        username: user.username,
        matchId: mid,
        sportSlug: match.sportSlug,
        marketId: mkid,
        optionId: oid,
        idempotencyKey: effectiveKey,
        points: cleanPoints,
        multiplier,
        potentialReward,
        netResult,
        status: PREDICTION_STATUS.PENDING,
        matchTitle: `${match.teamA?.name || "Team A"} vs ${match.teamB?.name || "Team B"}`,
        sportName: match.sportName || match.sportSlug,
        leagueName: match.leagueName || "",
        marketTitle: market.title,
        optionLabel: option.label,
        settledAt: null,
        settlementId: null,
        createdAt: now,
        updatedAt: now,
      };

      const insertRes = await db
        .collection(COLLECTIONS.PREDICTIONS)
        .insertOne(predDoc, sOpts);

      return {
        duplicate: false,
        prediction: { _id: insertRes.insertedId, ...predDoc },
        newBalance: debit.wallet.balance,
      };
    });

    if (result.duplicate) {
      return {
        ok: false,
        duplicate: true,
        error: "Duplicate prediction submission detected and prevented.",
        prediction: serializeDoc(result.prediction),
      };
    }

    emitUserEvent(user.id, "wallet:updated", { balance: result.newBalance });

    return {
      ok: true,
      prediction: serializeDoc(result.prediction),
      newBalance: result.newBalance,
    };
  } catch (err) {
    const code = String(err?.message || "");
    if (err?.code === 11000 || code === "DUPLICATE_SUBMISSION") {
      return { ok: false, error: "Duplicate prediction submission blocked." };
    }
    if (code === "INSUFFICIENT_BALANCE") {
      return { ok: false, error: "Insufficient virtual coin balance." };
    }
    if (code === "MATCH_NOT_FOUND") {
      return { ok: false, error: "Selected match was not found." };
    }
    if (code.startsWith("MATCH_NOT_OPEN:")) {
      const status = code.split(":")[1];
      return {
        ok: false,
        error: `Predictions are closed because this match is ${status}.`,
      };
    }
    if (code === "MATCH_MARKETS_CLOSED" || code === "MARKET_CLOSED") {
      return {
        ok: false,
        error: "This prediction market is currently closed.",
      };
    }
    if (code === "MARKET_NOT_FOUND" || code === "OPTION_NOT_FOUND") {
      return { ok: false, error: "Prediction market option is no longer valid." };
    }
    console.error("[placeVirtualPrediction error]", err);
    return { ok: false, error: "Unable to submit virtual prediction right now." };
  }
}
