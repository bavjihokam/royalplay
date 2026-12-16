"use server";

import { revalidatePath } from "next/cache";
import { assertActionAuth } from "@/lib/auth";
import { placeVirtualPrediction } from "@/lib/prediction-engine";

export async function submitPredictionAction(payload) {
  const auth = await assertActionAuth();
  if (!auth.ok) return auth;

  const result = await placeVirtualPrediction({
    user: auth.user,
    matchId: payload?.matchId,
    marketId: payload?.marketId,
    optionId: payload?.optionId,
    points: payload?.points,
    idempotencyKey: payload?.idempotencyKey || "",
  });

  if (result.ok) {
    revalidatePath("/");
    revalidatePath(`/match/${payload?.matchId}`);
    revalidatePath("/my-predictions");
    revalidatePath("/wallet");
    revalidatePath("/transactions");
    revalidatePath("/leaderboard");
  }

  return result;
}
