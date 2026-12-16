import { getDb } from "@/lib/mongodb";
import { COLLECTIONS, DEFAULT_SETTINGS, ensureIndexes } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";

export async function getAppSettings() {
  const db = await getDb();
  await ensureIndexes(db);
  const existing = await db
    .collection(COLLECTIONS.APPLICATION_SETTINGS)
    .findOne({ key: "global" });

  if (!existing) {
    const doc = {
      ...DEFAULT_SETTINGS,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await db
      .collection(COLLECTIONS.APPLICATION_SETTINGS)
      .updateOne({ key: "global" }, { $setOnInsert: doc }, { upsert: true });
    return serializeDoc(doc);
  }

  return serializeDoc({ ...DEFAULT_SETTINGS, ...existing });
}
