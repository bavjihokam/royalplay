import { ObjectId } from "mongodb";

export function isValidObjectId(id) {
  if (!id) return false;
  if (id instanceof ObjectId) return true;
  if (typeof id !== "string") return false;
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

export function toObjectId(id) {
  if (id instanceof ObjectId) return id;
  if (isValidObjectId(id)) return new ObjectId(id);
  return null;
}

export function serializeDoc(doc) {
  if (doc === null || doc === undefined) return doc;
  if (doc instanceof Date) return doc.toISOString();
  if (doc instanceof ObjectId) return doc.toString();
  if (Array.isArray(doc)) return doc.map(serializeDoc);
  if (typeof doc === "object") {
    const out = {};
    for (const [k, v] of Object.entries(doc)) {
      if (k === "_id") {
        out.id = v instanceof ObjectId ? v.toString() : String(v);
        out._id = out.id;
      } else {
        out[k] = serializeDoc(v);
      }
    }
    return out;
  }
  return doc;
}
