// Secure First-Admin Bootstrap Script
// Requires ADMIN_SETUP_SECRET environment variable (never exposed publicly)
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { MongoClient } = require("mongodb");

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    const full = path.join(__dirname, "..", file);
    if (!fs.existsSync(full)) continue;
    for (const raw of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const idx = line.indexOf("=");
      if (idx === -1) continue;
      const k = line.slice(0, idx).trim();
      let v = line.slice(idx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

async function main() {
  loadEnv();

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || "royalplay";
  const setupSecret = process.env.ADMIN_SETUP_SECRET;
  const providedSecret = process.argv[2] || process.env.ADMIN_SETUP_SECRET;

  if (!uri) {
    console.error("Error: MONGODB_URI is missing.");
    process.exit(1);
  }
  if (!setupSecret || setupSecret.length < 16) {
    console.error("Error: ADMIN_SETUP_SECRET must be set (>= 16 chars) to run admin bootstrap.");
    process.exit(1);
  }
  if (providedSecret !== setupSecret) {
    console.error("Error: Invalid ADMIN_SETUP_SECRET provided.");
    process.exit(1);
  }

  const email = (process.env.ADMIN_EMAIL || "admin@royalplay.app").toLowerCase();
  const username = process.env.ADMIN_USERNAME || "royaladmin";
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    console.error("Error: Set ADMIN_PASSWORD (>= 8 chars) in .env.local or environment.");
    process.exit(1);
  }

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db(dbName);
    const existing = await db.collection("users").findOne({
      $or: [{ email }, { username }],
    });

    const now = new Date();
    const passwordHash = await bcrypt.hash(password, 12);

    if (existing) {
      await db.collection("users").updateOne(
        { _id: existing._id },
        {
          $set: {
            role: "super_admin",
            status: "active",
            passwordHash,
            updatedAt: now,
          },
        }
      );
      console.log(`Updated existing Super Admin: ${existing.username} (${existing.email})`);
    } else {
      const res = await db.collection("users").insertOne({
        email,
        username,
        passwordHash,
        role: "super_admin",
        status: "active",
        avatar: "",
        bio: "RoyalPlay Platform Super Administrator",
        emailVerified: true,
        notificationPrefs: { inApp: true, matchAlerts: true, browserPush: false },
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      });

      await db.collection("virtual_wallets").updateOne(
        { userId: res.insertedId },
        {
          $setOnInsert: {
            userId: res.insertedId,
            balance: 5000,
            totalEarned: 5000,
            totalUsed: 0,
            totalRewards: 0,
            currency: "VCOIN",
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true }
      );

      await db.collection("virtual_transactions").insertOne({
        userId: res.insertedId,
        type: "welcome_bonus",
        amount: 5000,
        balanceBefore: 0,
        balanceAfter: 5000,
        referenceType: "admin_bootstrap",
        referenceId: res.insertedId.toString(),
        reason: "Super Admin initial demonstration coin allocation",
        performedBy: res.insertedId,
        idempotencyKey: `welcome:${res.insertedId.toString()}`,
        createdAt: now,
      });

      await db.collection("admin_logs").insertOne({
        adminId: res.insertedId,
        adminUsername: username,
        adminRole: "super_admin",
        action: "system.create_super_admin",
        targetType: "user",
        targetId: res.insertedId.toString(),
        reason: "Initial secure CLI admin bootstrap",
        before: null,
        after: { email, username, role: "super_admin" },
        ip: "cli",
        createdAt: now,
      });

      console.log(`Created Super Admin: ${username} (${email})`);
    }
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("[create-admin failed]", err);
  process.exit(1);
});
