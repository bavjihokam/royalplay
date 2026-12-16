import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "royalplay";

if (!uri) {
  throw new Error("Missing MONGODB_URI environment variable");
}

const options = {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
};

let clientPromise;

if (process.env.NODE_ENV === "development") {
  if (!global._royalPlayMongoClientPromise) {
    const client = new MongoClient(uri, options);
    global._royalPlayMongoClientPromise = client.connect();
  }
  clientPromise = global._royalPlayMongoClientPromise;
} else {
  if (!global._royalPlayMongoClientPromiseProd) {
    const client = new MongoClient(uri, options);
    global._royalPlayMongoClientPromiseProd = client.connect();
  }
  clientPromise = global._royalPlayMongoClientPromiseProd;
}

export async function getClient() {
  return clientPromise;
}

export async function getDb() {
  const client = await clientPromise;
  return client.db(dbName);
}

/**
 * Executes an async operation inside a MongoDB transaction when supported
 * by the deployment (Atlas replica sets / sharded clusters). Falls back cleanly
 * to non-transactional atomic operations if connected to a standalone instance.
 */
export async function withDbTransaction(work) {
  const client = await clientPromise;
  const db = client.db(dbName);
  const session = client.startSession();
  try {
    let result;
    await session.withTransaction(
      async () => {
        result = await work(db, session);
      },
      {
        readConcern: { level: "majority" },
        writeConcern: { w: "majority" },
      }
    );
    return result;
  } catch (err) {
    const msg = String(err?.message || "");
    if (
      msg.includes("Transaction numbers are only allowed on a replica set") ||
      msg.includes("does not support transactions")
    ) {
      return work(db, null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export default clientPromise;
