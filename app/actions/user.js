"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { assertActionAuth } from "@/lib/auth";
import { toObjectId } from "@/lib/db-utils";
import { sanitizeText, validateSafeUrl } from "@/lib/validation";

export async function updateProfileAction(_prevState, formData) {
  const auth = await assertActionAuth();
  if (!auth.ok) return auth;

  const bio = sanitizeText(formData.get("bio") || "", 240);
  const avatarRaw = formData.get("avatar") || "";
  const avatar = avatarRaw ? validateSafeUrl(String(avatarRaw)) : "";
  if (avatarRaw && !avatar) {
    return {
      ok: false,
      error: "Profile photo URL must be a valid https:// URL or safe image upload.",
    };
  }

  const inApp = formData.get("inApp") !== "off";
  const matchAlerts = formData.get("matchAlerts") !== "off";
  const browserPush = formData.get("browserPush") === "on";

  const db = await getDb();
  const uid = toObjectId(auth.user.id);
  await db.collection(COLLECTIONS.USERS).updateOne(
    { _id: uid },
    {
      $set: {
        bio,
        avatar,
        notificationPrefs: { inApp, matchAlerts, browserPush },
        updatedAt: new Date(),
      },
    }
  );

  revalidatePath("/profile");
  revalidatePath("/settings");
  return { ok: true, message: "Profile and preferences saved." };
}

export async function markNotificationReadAction(notificationId) {
  const auth = await assertActionAuth();
  if (!auth.ok) return auth;

  const nid = toObjectId(notificationId);
  const uid = toObjectId(auth.user.id);
  if (!nid || !uid) return { ok: false, error: "Invalid notification ID." };

  const db = await getDb();
  await db.collection(COLLECTIONS.NOTIFICATIONS).updateOne(
    { _id: nid, userId: uid },
    { $set: { isRead: true, readAt: new Date() } }
  );

  revalidatePath("/notifications");
  return { ok: true };
}

export async function markAllNotificationsReadAction() {
  const auth = await assertActionAuth();
  if (!auth.ok) return auth;

  const uid = toObjectId(auth.user.id);
  const db = await getDb();
  await db.collection(COLLECTIONS.NOTIFICATIONS).updateMany(
    { userId: uid, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  revalidatePath("/notifications");
  return { ok: true };
}
