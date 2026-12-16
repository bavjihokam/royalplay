import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { toObjectId } from "@/lib/db-utils";
import { sanitizeText } from "@/lib/validation";

export async function logAdminAction({
  adminUser,
  action,
  targetType,
  targetId = null,
  reason = "",
  before = null,
  after = null,
  ip = "server",
  session = null,
}) {
  const db = await getDb();
  const doc = {
    adminId: toObjectId(adminUser?.id || adminUser?._id) || null,
    adminUsername: adminUser?.username || "system",
    adminRole: adminUser?.role || "admin",
    action: sanitizeText(action, 80),
    targetType: sanitizeText(targetType, 60),
    targetId: targetId ? String(targetId) : null,
    reason: sanitizeText(reason, 400),
    before,
    after,
    ip: sanitizeText(ip, 64),
    createdAt: new Date(),
  };

  await db
    .collection(COLLECTIONS.ADMIN_LOGS)
    .insertOne(doc, session ? { session } : {});

  return doc;
}
