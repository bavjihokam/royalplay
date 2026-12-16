import { getDb, withDbTransaction } from "@/lib/mongodb";
import { COLLECTIONS, TRANSACTION_TYPES } from "@/models/collections";
import { serializeDoc, toObjectId } from "@/lib/db-utils";
import { roundCoins } from "@/lib/utils";
import { sanitizeText, validateAdjustmentAmount } from "@/lib/validation";
import { logAdminAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { emitUserEvent } from "@/lib/realtime";

export async function ensureWallet(db, userId, session = null) {
  const uid = toObjectId(userId);
  if (!uid) throw new Error("Invalid userId for wallet");
  const now = new Date();
  const opts = session ? { session, upsert: true } : { upsert: true };
  await db.collection(COLLECTIONS.VIRTUAL_WALLETS).updateOne(
    { userId: uid },
    {
      $setOnInsert: {
        userId: uid,
        balance: 0,
        lockedBalance: 0,
        totalDeposited: 0,
        totalWithdrawn: 0,
        totalEarned: 0,
        totalUsed: 0,
        totalRewards: 0,
        currency: "INR",
        createdAt: now,
        updatedAt: now,
      },
    },
    opts
  );
  return db
    .collection(COLLECTIONS.VIRTUAL_WALLETS)
    .findOne({ userId: uid }, session ? { session } : {});
}

export async function getWalletSummary(userId) {
  const uid = toObjectId(userId);
  if (!uid) return null;
  const db = await getDb();
  const wallet = await ensureWallet(db, uid);
  return serializeDoc(wallet);
}

export async function creditWallet({
  db,
  session = null,
  userId,
  amount,
  type,
  reason,
  referenceType = null,
  referenceId = null,
  performedBy = null,
  idempotencyKey = null,
}) {
  const uid = toObjectId(userId);
  const cleanAmount = roundCoins(amount);
  if (!uid || cleanAmount <= 0) {
    throw new Error("Invalid credit amount or userId.");
  }

  if (idempotencyKey) {
    const existingTx = await db
      .collection(COLLECTIONS.VIRTUAL_TRANSACTIONS)
      .findOne({ idempotencyKey }, session ? { session } : {});
    if (existingTx) {
      const currentWallet = await ensureWallet(db, uid, session);
      return {
        duplicate: true,
        wallet: currentWallet,
        transaction: existingTx,
      };
    }
  }

  await ensureWallet(db, uid, session);

  const now = new Date();
  const incDoc = {
    balance: cleanAmount,
    totalEarned: cleanAmount,
  };
  if (type === TRANSACTION_TYPES.PREDICTION_REWARD) {
    incDoc.totalRewards = cleanAmount;
  }
  if (type === TRANSACTION_TYPES.DEPOSIT) {
    incDoc.totalDeposited = cleanAmount;
  }

  const updatedWallet = await db.collection(COLLECTIONS.VIRTUAL_WALLETS).findOneAndUpdate(
    { userId: uid },
    {
      $inc: incDoc,
      $set: { updatedAt: now },
    },
    {
      returnDocument: "after",
      ...(session ? { session } : {}),
    }
  );

  const balanceAfter = roundCoins(updatedWallet.balance);
  const balanceBefore = roundCoins(balanceAfter - cleanAmount);

  const txDoc = {
    userId: uid,
    type,
    amount: cleanAmount,
    balanceBefore,
    balanceAfter,
    referenceType,
    referenceId: referenceId ? String(referenceId) : null,
    reason: sanitizeText(reason || type, 300),
    performedBy: performedBy ? toObjectId(performedBy) : null,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    createdAt: now,
  };

  await db
    .collection(COLLECTIONS.VIRTUAL_TRANSACTIONS)
    .insertOne(txDoc, session ? { session } : {});

  return {
    duplicate: false,
    wallet: updatedWallet,
    transaction: txDoc,
  };
}

export async function debitWallet({
  db,
  session = null,
  userId,
  amount,
  type,
  reason,
  referenceType = null,
  referenceId = null,
  performedBy = null,
  idempotencyKey = null,
}) {
  const uid = toObjectId(userId);
  const cleanAmount = roundCoins(amount);
  if (!uid || cleanAmount <= 0) {
    throw new Error("Invalid debit amount or userId.");
  }

  if (idempotencyKey) {
    const existingTx = await db
      .collection(COLLECTIONS.VIRTUAL_TRANSACTIONS)
      .findOne({ idempotencyKey }, session ? { session } : {});
    if (existingTx) {
      const currentWallet = await ensureWallet(db, uid, session);
      return {
        duplicate: true,
        wallet: currentWallet,
        transaction: existingTx,
      };
    }
  }

  await ensureWallet(db, uid, session);

  const now = new Date();
  const incDoc = {
    balance: -cleanAmount,
  };
  if (type === TRANSACTION_TYPES.PREDICTION_ENTRY) {
    incDoc.totalUsed = cleanAmount;
  }

  const updatedWallet = await db.collection(COLLECTIONS.VIRTUAL_WALLETS).findOneAndUpdate(
    { userId: uid, balance: { $gte: cleanAmount } },
    {
      $inc: incDoc,
      $set: { updatedAt: now },
    },
    {
      returnDocument: "after",
      ...(session ? { session } : {}),
    }
  );

  if (!updatedWallet) {
    return {
      insufficientBalance: true,
      wallet: null,
      transaction: null,
    };
  }

  const balanceAfter = roundCoins(updatedWallet.balance);
  const balanceBefore = roundCoins(balanceAfter + cleanAmount);

  const txDoc = {
    userId: uid,
    type,
    amount: -cleanAmount,
    balanceBefore,
    balanceAfter,
    referenceType,
    referenceId: referenceId ? String(referenceId) : null,
    reason: sanitizeText(reason || type, 300),
    performedBy: performedBy ? toObjectId(performedBy) : null,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    createdAt: now,
  };

  await db
    .collection(COLLECTIONS.VIRTUAL_TRANSACTIONS)
    .insertOne(txDoc, session ? { session } : {});

  return {
    duplicate: false,
    insufficientBalance: false,
    wallet: updatedWallet,
    transaction: txDoc,
  };
}

export async function adminAdjustVirtualWallet({
  adminUser,
  targetUserId,
  amount,
  reason,
}) {
  const uid = toObjectId(targetUserId);
  if (!uid) {
    return { ok: false, error: "Invalid target user ID." };
  }

  const validAmt = validateAdjustmentAmount(amount);
  if (!validAmt.ok) return validAmt;

  const cleanReason = sanitizeText(reason, 300);
  if (cleanReason.length < 4) {
    return { ok: false, error: "An administrative adjustment reason (min 4 chars) is required." };
  }

  const delta = validAmt.value;

  const outcome = await withDbTransaction(async (db, session) => {
    const targetUser = await db
      .collection(COLLECTIONS.USERS)
      .findOne({ _id: uid }, session ? { session } : {});
    if (!targetUser) {
      throw new Error("TARGET_NOT_FOUND");
    }

    let result;
    if (delta > 0) {
      result = await creditWallet({
        db,
        session,
        userId: uid,
        amount: delta,
        type: TRANSACTION_TYPES.ADMIN_ADJUSTMENT,
        reason: cleanReason,
        referenceType: "admin_adjustment",
        referenceId: String(adminUser.id),
        performedBy: adminUser.id,
      });
    } else {
      result = await debitWallet({
        db,
        session,
        userId: uid,
        amount: Math.abs(delta),
        type: TRANSACTION_TYPES.ADMIN_ADJUSTMENT,
        reason: cleanReason,
        referenceType: "admin_adjustment",
        referenceId: String(adminUser.id),
        performedBy: adminUser.id,
      });
      if (result.insufficientBalance) {
        throw new Error("INSUFFICIENT_TARGET_BALANCE");
      }
    }

    await logAdminAction({
      adminUser,
      action: "wallet.admin_adjustment",
      targetType: "user",
      targetId: uid.toString(),
      reason: cleanReason,
      before: { balance: result.transaction.balanceBefore },
      after: {
        balance: result.transaction.balanceAfter,
        adjustmentAmount: delta,
      },
      session,
    });

    await createNotification({
      userId: uid,
      type: "wallet",
      title: delta > 0 ? "Wallet Balance Credited" : "Wallet Balance Adjusted",
      message: `${delta > 0 ? "+" : "-"}₹${Math.abs(delta)} (${cleanReason}). New balance: ₹${result.transaction.balanceAfter}.`,
      link: "/wallet",
      session,
    });

    return {
      targetUsername: targetUser.username,
      balanceBefore: result.transaction.balanceBefore,
      balanceAfter: result.transaction.balanceAfter,
      amount: delta,
    };
  }).catch((err) => {
    if (err.message === "TARGET_NOT_FOUND") {
      return { error: "Target user not found." };
    }
    if (err.message === "INSUFFICIENT_TARGET_BALANCE") {
      return { error: "Target user does not have enough INR balance for this deduction." };
    }
    throw err;
  });

  if (outcome?.error) {
    return { ok: false, error: outcome.error };
  }

  emitUserEvent(uid.toString(), "wallet:updated", {
    balance: outcome.balanceAfter,
  });

  return { ok: true, ...outcome };
}
