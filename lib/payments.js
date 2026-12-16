import { getDb, withDbTransaction } from "@/lib/mongodb";
import {
  COLLECTIONS,
  PAYMENT_STATUS,
  TRANSACTION_TYPES,
  ensureIndexes,
} from "@/models/collections";
import { toObjectId, serializeDoc } from "@/lib/db-utils";
import { roundCoins } from "@/lib/utils";
import {
  sanitizeText,
  validateInrAmount,
  validateUtr,
  validateUpiId,
  validateBankDetails,
  validateProofImage,
} from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAppSettings } from "@/lib/settings";
import { creditWallet, ensureWallet } from "@/lib/wallet";
import { logAdminAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { emitUserEvent, emitRealtimeEvent } from "@/lib/realtime";

// ================= USER DEPOSIT REQUEST (MANUAL UPI + UTR) =================

export async function createDepositRequest({
  user,
  amount,
  utr,
  paymentNote = "",
  proofImage = "",
}) {
  if (!user?.id) return { ok: false, error: "Authentication required." };

  const rl = checkRateLimit(`deposit:${user.id}`, { limit: 8, windowMs: 600_000 });
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many deposit requests. Please wait ${rl.retryAfterSec}s.`,
    };
  }

  const settings = await getAppSettings();
  const amtRes = validateInrAmount(
    amount,
    Number(settings.minDeposit || 100),
    Number(settings.maxDeposit || 100000),
    "Deposit"
  );
  if (!amtRes.ok) return amtRes;

  const utrRes = validateUtr(utr);
  if (!utrRes.ok) return utrRes;

  const proofRes = validateProofImage(proofImage);
  if (!proofRes.ok) return proofRes;

  const db = await getDb();
  await ensureIndexes(db);

  const uid = toObjectId(user.id);
  const now = new Date();
  const doc = {
    userId: uid,
    username: user.username,
    userEmail: user.email,
    amount: amtRes.value,
    currency: "INR",
    utr: utrRes.value,
    upiIdUsed: settings.upiId || "royalplay@upi",
    paymentNote: sanitizeText(paymentNote, 200),
    proofImage: proofRes.value,
    status: PAYMENT_STATUS.PENDING,
    reviewedBy: null,
    reviewedByUsername: null,
    reviewNote: "",
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const res = await db.collection(COLLECTIONS.DEPOSIT_REQUESTS).insertOne(doc);
    await createNotification({
      userId: uid,
      type: "wallet",
      title: "UPI Deposit Submitted",
      message: `Deposit request of ₹${amtRes.value} (UTR: ${utrRes.value}) is pending admin verification.`,
      link: "/deposit",
    });

    emitRealtimeEvent("admin:payment_request", {
      kind: "deposit",
      requestId: res.insertedId.toString(),
      amount: amtRes.value,
    });

    return {
      ok: true,
      request: serializeDoc({ _id: res.insertedId, ...doc }),
      message: `Deposit request of ₹${amtRes.value} submitted! Admin will verify UTR ${utrRes.value} shortly.`,
    };
  } catch (err) {
    if (err?.code === 11000) {
      return {
        ok: false,
        error: `UTR ${utrRes.value} has already been submitted. Duplicate UTR numbers are blocked.`,
      };
    }
    console.error("[createDepositRequest error]", err);
    return { ok: false, error: "Could not submit deposit request right now." };
  }
}

// ================= ADMIN REVIEW DEPOSIT (IDEMPOTENT) =================

export async function reviewDepositRequest({
  adminUser,
  requestId,
  decision,
  reviewNote = "",
}) {
  const rid = toObjectId(requestId);
  if (!rid) return { ok: false, error: "Invalid deposit request ID." };
  if (decision !== PAYMENT_STATUS.APPROVED && decision !== PAYMENT_STATUS.REJECTED) {
    return { ok: false, error: "Decision must be approved or rejected." };
  }

  const cleanNote = sanitizeText(reviewNote, 300);
  if (decision === PAYMENT_STATUS.REJECTED && cleanNote.length < 4) {
    return { ok: false, error: "A rejection reason (min 4 characters) is required." };
  }

  let notifyPayload = null;
  let walletEvent = null;

  try {
    const updated = await withDbTransaction(async (db, session) => {
      const sOpts = session ? { session } : {};
      const now = new Date();

      // Atomic conditional state transition guarantees single-execution idempotency
      const locked = await db
        .collection(COLLECTIONS.DEPOSIT_REQUESTS)
        .findOneAndUpdate(
          { _id: rid, status: PAYMENT_STATUS.PENDING },
          {
            $set: {
              status: decision,
              reviewedBy: toObjectId(adminUser.id),
              reviewedByUsername: adminUser.username,
              reviewNote:
                cleanNote ||
                (decision === PAYMENT_STATUS.APPROVED
                  ? "UPI payment verified in bank statement"
                  : "Rejected by administrator"),
              reviewedAt: now,
              updatedAt: now,
            },
          },
          { returnDocument: "after", ...sOpts }
        );

      if (!locked) {
        throw new Error("ALREADY_PROCESSED");
      }

      if (decision === PAYMENT_STATUS.APPROVED) {
        const creditRes = await creditWallet({
          db,
          session,
          userId: locked.userId,
          amount: locked.amount,
          type: TRANSACTION_TYPES.DEPOSIT,
          reason: `UPI Deposit Approved (UTR: ${locked.utr})`,
          referenceType: "deposit_request",
          referenceId: rid.toString(),
          performedBy: adminUser.id,
          idempotencyKey: `deposit:${rid.toString()}`,
        });

        walletEvent = {
          userId: locked.userId.toString(),
          balance: creditRes.wallet.balance,
        };
        notifyPayload = {
          userId: locked.userId,
          type: "wallet",
          title: "UPI Deposit Approved!",
          message: `₹${locked.amount} (UTR: ${locked.utr}) has been credited to your RoyalPlay INR wallet.`,
          link: "/wallet",
        };
      } else {
        notifyPayload = {
          userId: locked.userId,
          type: "wallet",
          title: "UPI Deposit Rejected",
          message: `Deposit request of ₹${locked.amount} (UTR: ${locked.utr}) was rejected. Reason: ${cleanNote}`,
          link: "/deposit",
        };
      }

      await logAdminAction({
        adminUser,
        action:
          decision === PAYMENT_STATUS.APPROVED
            ? "deposit.approve"
            : "deposit.reject",
        targetType: "deposit_request",
        targetId: rid.toString(),
        reason: cleanNote || `Deposit ${decision}`,
        before: { status: PAYMENT_STATUS.PENDING },
        after: {
          status: decision,
          amount: locked.amount,
          utr: locked.utr,
          userId: locked.userId.toString(),
        },
        session,
      });

      return locked;
    });

    if (notifyPayload) await createNotification(notifyPayload);
    if (walletEvent) {
      emitUserEvent(walletEvent.userId, "wallet:updated", {
        balance: walletEvent.balance,
      });
    }

    return {
      ok: true,
      request: serializeDoc(updated),
      message:
        decision === PAYMENT_STATUS.APPROVED
          ? `Approved deposit of ₹${updated.amount} for ${updated.username}.`
          : `Rejected deposit request (${updated.utr}).`,
    };
  } catch (err) {
    if (err?.message === "ALREADY_PROCESSED") {
      return {
        ok: false,
        error: "This deposit request has already been processed.",
      };
    }
    console.error("[reviewDepositRequest error]", err);
    return { ok: false, error: "Could not process deposit review safely." };
  }
}

// ================= USER WITHDRAWAL REQUEST (ATOMIC BALANCE LOCK) =================

export async function createWithdrawalRequest({
  user,
  amount,
  method = "upi",
  upiId = "",
  bankDetails = null,
}) {
  if (!user?.id) return { ok: false, error: "Authentication required." };

  const rl = checkRateLimit(`withdraw:${user.id}`, { limit: 6, windowMs: 600_000 });
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many withdrawal requests. Please wait ${rl.retryAfterSec}s.`,
    };
  }

  const settings = await getAppSettings();
  const amtRes = validateInrAmount(
    amount,
    Number(settings.minWithdrawal || 200),
    Number(settings.maxWithdrawal || 50000),
    "Withdrawal"
  );
  if (!amtRes.ok) return amtRes;

  const cleanMethod = method === "bank" ? "bank" : "upi";
  let cleanUpi = "";
  let cleanBank = null;

  if (cleanMethod === "upi") {
    const upiRes = validateUpiId(upiId);
    if (!upiRes.ok) return upiRes;
    cleanUpi = upiRes.value;
  } else {
    const bankRes = validateBankDetails(bankDetails);
    if (!bankRes.ok) return bankRes;
    cleanBank = bankRes.value;
  }

  const uid = toObjectId(user.id);

  try {
    const result = await withDbTransaction(async (db, session) => {
      const sOpts = session ? { session } : {};
      await ensureWallet(db, uid, session);

      const now = new Date();
      // Atomic balance guard: deduct from balance and place into lockedBalance simultaneously
      const updatedWallet = await db
        .collection(COLLECTIONS.VIRTUAL_WALLETS)
        .findOneAndUpdate(
          { userId: uid, balance: { $gte: amtRes.value } },
          {
            $inc: {
              balance: -amtRes.value,
              lockedBalance: amtRes.value,
            },
            $set: { updatedAt: now },
          },
          { returnDocument: "after", ...sOpts }
        );

      if (!updatedWallet) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const reqDoc = {
        userId: uid,
        username: user.username,
        userEmail: user.email,
        amount: amtRes.value,
        currency: "INR",
        method: cleanMethod,
        upiId: cleanUpi,
        bankDetails: cleanBank,
        status: PAYMENT_STATUS.PENDING,
        payoutUtr: "",
        reviewedBy: null,
        reviewedByUsername: null,
        reviewNote: "",
        reviewedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      const insertRes = await db
        .collection(COLLECTIONS.WITHDRAWAL_REQUESTS)
        .insertOne(reqDoc, sOpts);

      const balanceAfter = roundCoins(updatedWallet.balance);
      const balanceBefore = roundCoins(balanceAfter + amtRes.value);

      await db.collection(COLLECTIONS.VIRTUAL_TRANSACTIONS).insertOne(
        {
          userId: uid,
          type: TRANSACTION_TYPES.WITHDRAWAL_HOLD,
          amount: -amtRes.value,
          balanceBefore,
          balanceAfter,
          referenceType: "withdrawal_request",
          referenceId: insertRes.insertedId.toString(),
          reason:
            cleanMethod === "upi"
              ? `Withdrawal requested to UPI ${cleanUpi} (Pending Admin Payout)`
              : `Withdrawal requested to Bank ****${cleanBank.accountNumber.slice(-4)} (${cleanBank.ifsc})`,
          performedBy: uid,
          idempotencyKey: `wd_hold:${insertRes.insertedId.toString()}`,
          createdAt: now,
        },
        sOpts
      );

      return {
        request: { _id: insertRes.insertedId, ...reqDoc },
        newBalance: balanceAfter,
      };
    });

    await createNotification({
      userId: uid,
      type: "wallet",
      title: "Withdrawal Request Submitted",
      message: `₹${amtRes.value} has been locked for payout to ${
        cleanMethod === "upi" ? cleanUpi : `Bank ****${cleanBank.accountNumber.slice(-4)}`
      }. Admin will process your payout shortly.`,
      link: "/withdraw",
    });

    emitUserEvent(uid.toString(), "wallet:updated", {
      balance: result.newBalance,
    });
    emitRealtimeEvent("admin:payment_request", {
      kind: "withdrawal",
      requestId: result.request._id.toString(),
      amount: amtRes.value,
    });

    return {
      ok: true,
      request: serializeDoc(result.request),
      newBalance: result.newBalance,
      message: `Withdrawal request of ₹${amtRes.value} submitted! Amount locked until admin payout.`,
    };
  } catch (err) {
    if (err?.message === "INSUFFICIENT_BALANCE") {
      return {
        ok: false,
        error: "Insufficient available INR balance for this withdrawal.",
      };
    }
    console.error("[createWithdrawalRequest error]", err);
    return { ok: false, error: "Could not submit withdrawal request right now." };
  }
}

// ================= ADMIN REVIEW WITHDRAWAL (IDEMPOTENT PAYOUT / REFUND) =================

export async function reviewWithdrawalRequest({
  adminUser,
  requestId,
  decision,
  payoutUtr = "",
  reviewNote = "",
}) {
  const rid = toObjectId(requestId);
  if (!rid) return { ok: false, error: "Invalid withdrawal request ID." };
  if (decision !== PAYMENT_STATUS.APPROVED && decision !== PAYMENT_STATUS.REJECTED) {
    return { ok: false, error: "Decision must be approved or rejected." };
  }

  let cleanPayoutUtr = "";
  const cleanNote = sanitizeText(reviewNote, 300);

  if (decision === PAYMENT_STATUS.APPROVED) {
    const utrRes = validateUtr(payoutUtr);
    if (!utrRes.ok) {
      return {
        ok: false,
        error: "Please enter a valid Payout UTR / Bank Reference (8-24 chars) to mark withdrawal paid.",
      };
    }
    cleanPayoutUtr = utrRes.value;
  } else if (cleanNote.length < 4) {
    return {
      ok: false,
      error: "Please enter a rejection reason (min 4 chars) to refund the user's balance.",
    };
  }

  let notifyPayload = null;
  let walletEvent = null;

  try {
    const updated = await withDbTransaction(async (db, session) => {
      const sOpts = session ? { session } : {};
      const now = new Date();

      const locked = await db
        .collection(COLLECTIONS.WITHDRAWAL_REQUESTS)
        .findOneAndUpdate(
          { _id: rid, status: PAYMENT_STATUS.PENDING },
          {
            $set: {
              status: decision,
              payoutUtr: cleanPayoutUtr,
              reviewedBy: toObjectId(adminUser.id),
              reviewedByUsername: adminUser.username,
              reviewNote:
                cleanNote ||
                (decision === PAYMENT_STATUS.APPROVED
                  ? `Paid via manual transfer (UTR: ${cleanPayoutUtr})`
                  : "Rejected and refunded"),
              reviewedAt: now,
              updatedAt: now,
            },
          },
          { returnDocument: "after", ...sOpts }
        );

      if (!locked) {
        throw new Error("ALREADY_PROCESSED");
      }

      const wallet = await ensureWallet(db, locked.userId, session);
      const releaseLock = Math.min(
        roundCoins(wallet.lockedBalance || 0),
        roundCoins(locked.amount)
      );

      if (decision === PAYMENT_STATUS.APPROVED) {
        const afterWallet = await db
          .collection(COLLECTIONS.VIRTUAL_WALLETS)
          .findOneAndUpdate(
            { userId: locked.userId },
            {
              $inc: {
                lockedBalance: -releaseLock,
                totalWithdrawn: roundCoins(locked.amount),
              },
              $set: { updatedAt: now },
            },
            { returnDocument: "after", ...sOpts }
          );

        await db.collection(COLLECTIONS.VIRTUAL_TRANSACTIONS).insertOne(
          {
            userId: locked.userId,
            type: TRANSACTION_TYPES.WITHDRAWAL_COMPLETED,
            amount: 0,
            balanceBefore: roundCoins(afterWallet.balance),
            balanceAfter: roundCoins(afterWallet.balance),
            referenceType: "withdrawal_request",
            referenceId: rid.toString(),
            reason: `Withdrawal Paid ₹${locked.amount} — Payout UTR: ${cleanPayoutUtr}`,
            performedBy: toObjectId(adminUser.id),
            idempotencyKey: `wd_paid:${rid.toString()}`,
            createdAt: now,
          },
          sOpts
        );

        notifyPayload = {
          userId: locked.userId,
          type: "wallet",
          title: "Withdrawal Paid!",
          message: `Your withdrawal of ₹${locked.amount} has been sent! Payout UTR: ${cleanPayoutUtr}.`,
          link: "/withdraw",
        };
      } else {
        // Rejected: release lockedBalance and atomically credit funds back to available balance
        const afterWallet = await db
          .collection(COLLECTIONS.VIRTUAL_WALLETS)
          .findOneAndUpdate(
            { userId: locked.userId },
            {
              $inc: {
                lockedBalance: -releaseLock,
                balance: roundCoins(locked.amount),
              },
              $set: { updatedAt: now },
            },
            { returnDocument: "after", ...sOpts }
          );

        const balanceAfter = roundCoins(afterWallet.balance);
        const balanceBefore = roundCoins(balanceAfter - locked.amount);

        await db.collection(COLLECTIONS.VIRTUAL_TRANSACTIONS).insertOne(
          {
            userId: locked.userId,
            type: TRANSACTION_TYPES.WITHDRAWAL_REFUND,
            amount: roundCoins(locked.amount),
            balanceBefore,
            balanceAfter,
            referenceType: "withdrawal_request",
            referenceId: rid.toString(),
            reason: `Withdrawal Rejected & Refunded: ${cleanNote}`,
            performedBy: toObjectId(adminUser.id),
            idempotencyKey: `wd_refund:${rid.toString()}`,
            createdAt: now,
          },
          sOpts
        );

        walletEvent = {
          userId: locked.userId.toString(),
          balance: balanceAfter,
        };
        notifyPayload = {
          userId: locked.userId,
          type: "wallet",
          title: "Withdrawal Rejected & Refunded",
          message: `₹${locked.amount} has been refunded to your wallet. Reason: ${cleanNote}`,
          link: "/wallet",
        };
      }

      await logAdminAction({
        adminUser,
        action:
          decision === PAYMENT_STATUS.APPROVED
            ? "withdrawal.approve_paid"
            : "withdrawal.reject_refund",
        targetType: "withdrawal_request",
        targetId: rid.toString(),
        reason: cleanNote || `Payout UTR: ${cleanPayoutUtr}`,
        before: { status: PAYMENT_STATUS.PENDING },
        after: {
          status: decision,
          amount: locked.amount,
          payoutUtr: cleanPayoutUtr,
          userId: locked.userId.toString(),
        },
        session,
      });

      return locked;
    });

    if (notifyPayload) await createNotification(notifyPayload);
    if (walletEvent) {
      emitUserEvent(walletEvent.userId, "wallet:updated", {
        balance: walletEvent.balance,
      });
    }

    return {
      ok: true,
      request: serializeDoc(updated),
      message:
        decision === PAYMENT_STATUS.APPROVED
          ? `Marked ₹${updated.amount} withdrawal paid (UTR: ${cleanPayoutUtr}).`
          : `Rejected withdrawal and refunded ₹${updated.amount} to ${updated.username}.`,
    };
  } catch (err) {
    if (err?.message === "ALREADY_PROCESSED") {
      return {
        ok: false,
        error: "This withdrawal request has already been processed.",
      };
    }
    console.error("[reviewWithdrawalRequest error]", err);
    return { ok: false, error: "Could not process withdrawal review safely." };
  }
}
