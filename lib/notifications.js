import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc, toObjectId } from "@/lib/db-utils";
import { sanitizeText } from "@/lib/validation";
import { emitUserEvent } from "@/lib/realtime";

export async function createNotification({
  userId,
  type = "system",
  title,
  message,
  link = "/",
  metadata = {},
  session = null,
}) {
  const uid = toObjectId(userId);
  if (!uid) return null;

  const db = await getDb();
  const doc = {
    userId: uid,
    type: sanitizeText(type, 50),
    title: sanitizeText(title, 140),
    message: sanitizeText(message, 500),
    link: sanitizeText(link, 200) || "/",
    isRead: false,
    readAt: null,
    metadata,
    createdAt: new Date(),
  };

  const res = await db
    .collection(COLLECTIONS.NOTIFICATIONS)
    .insertOne(doc, session ? { session } : {});

  const created = serializeDoc({ _id: res.insertedId, ...doc });
  emitUserEvent(uid.toString(), "notification:new", created);
  return created;
}

export async function createBulkNotifications(userIds, payload) {
  if (!Array.isArray(userIds) || userIds.length === 0) return 0;
  const db = await getDb();
  const now = new Date();
  const docs = userIds
    .map((id) => toObjectId(id))
    .filter(Boolean)
    .map((uid) => ({
      userId: uid,
      type: sanitizeText(payload.type || "announcement", 50),
      title: sanitizeText(payload.title, 140),
      message: sanitizeText(payload.message, 500),
      link: sanitizeText(payload.link || "/notifications", 200),
      isRead: false,
      readAt: null,
      metadata: payload.metadata || {},
      createdAt: now,
    }));

  if (docs.length === 0) return 0;
  await db.collection(COLLECTIONS.NOTIFICATIONS).insertMany(docs, { ordered: false });

  for (const doc of docs) {
    emitUserEvent(doc.userId.toString(), "notification:new", serializeDoc(doc));
  }

  return docs.length;
}
