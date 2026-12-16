"use server";

import { revalidatePath } from "next/cache";
import { assertActionAuth, assertActionAdmin } from "@/lib/auth";
import {
  createDepositRequest,
  reviewDepositRequest,
  createWithdrawalRequest,
  reviewWithdrawalRequest,
} from "@/lib/payments";
import { syncLiveSportsToMongo } from "@/services/sports-api";
import { logAdminAction } from "@/lib/audit";

export async function submitDepositRequestAction(payload) {
  const auth = await assertActionAuth();
  if (!auth.ok) return auth;

  const res = await createDepositRequest({
    user: auth.user,
    amount: payload?.amount,
    utr: payload?.utr,
    paymentNote: payload?.paymentNote || "",
    proofImage: payload?.proofImage || "",
  });

  if (res.ok) {
    revalidatePath("/deposit");
    revalidatePath("/wallet");
    revalidatePath("/admin/deposits");
  }
  return res;
}

export async function submitWithdrawalRequestAction(payload) {
  const auth = await assertActionAuth();
  if (!auth.ok) return auth;

  const res = await createWithdrawalRequest({
    user: auth.user,
    amount: payload?.amount,
    method: payload?.method || "upi",
    upiId: payload?.upiId || "",
    bankDetails: payload?.bankDetails || null,
  });

  if (res.ok) {
    revalidatePath("/withdraw");
    revalidatePath("/wallet");
    revalidatePath("/transactions");
    revalidatePath("/admin/withdrawals");
  }
  return res;
}

export async function adminReviewDepositAction({ requestId, decision, reviewNote }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const res = await reviewDepositRequest({
    adminUser: auth.user,
    requestId,
    decision,
    reviewNote,
  });

  if (res.ok) {
    revalidatePath("/admin/deposits");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/transactions");
    revalidatePath("/admin/audit-logs");
    revalidatePath("/wallet");
    revalidatePath("/deposit");
  }
  return res;
}

export async function adminReviewWithdrawalAction({
  requestId,
  decision,
  payoutUtr,
  reviewNote,
}) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const res = await reviewWithdrawalRequest({
    adminUser: auth.user,
    requestId,
    decision,
    payoutUtr,
    reviewNote,
  });

  if (res.ok) {
    revalidatePath("/admin/withdrawals");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/transactions");
    revalidatePath("/admin/audit-logs");
    revalidatePath("/wallet");
    revalidatePath("/withdraw");
  }
  return res;
}

export async function adminSyncSportsApiAction() {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const res = await syncLiveSportsToMongo({ force: true });
  await logAdminAction({
    adminUser: auth.user,
    action: "sports_api.sync",
    targetType: "matches",
    targetId: "external_feed",
    reason: res.message,
    after: {
      created: res.created || 0,
      updated: res.updated || 0,
      fetched: res.fetched || 0,
    },
  });

  revalidatePath("/");
  revalidatePath("/live");
  revalidatePath("/upcoming");
  revalidatePath("/results");
  revalidatePath("/sports");
  revalidatePath("/admin/matches");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/settings");
  return res;
}
