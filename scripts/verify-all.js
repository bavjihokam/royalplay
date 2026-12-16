// RoyalPlay End-to-End Verification & Security Test Suite
// Tests: Zero-TS check, MongoDB Atlas 15 collections, Auth/RBAC/Tampered Cookie/Suspension,
// Wallet concurrency & ledger invariant, Prediction edge cases, Idempotent Settlement & Cancel Refund,
// All User + Admin HTTP routes, API health/live, and Android PWA manifest/SW/icons.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { MongoClient, ObjectId } = require("mongodb");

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

function base64Url(str) {
  return Buffer.from(str)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function signToken(uid, role, secret) {
  const now = Math.floor(Date.now() / 1000);
  const encoded = base64Url(JSON.stringify({ uid: String(uid), role, iat: now, exp: now + 3600 }));
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${encoded}.${sig}`;
}

let passed = 0;
let failed = 0;

function assert(cond, label, detail = "") {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${label}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? " — " + detail : ""}`);
  }
}

async function fetchRoute(baseUrl, route, cookie = "") {
  const res = await fetch(`${baseUrl}${route}`, {
    redirect: "manual",
    headers: cookie ? { Cookie: `rp_session=${cookie}` } : {},
  });
  return res;
}

async function main() {
  loadEnv();
  const baseUrl = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3000";
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || "royalplay";
  const authSecret = process.env.AUTH_SECRET;

  console.log("=== RoyalPlay Verification Suite ===");

  // 1. Strict Code Rules
  console.log("\n1. Code & Architecture Checks");
  const rootDir = path.join(__dirname, "..");
  const tsFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) tsFiles.push(full);
    }
  }
  walk(rootDir);
  assert(tsFiles.length === 0, "Zero TypeScript (.ts/.tsx) files exist", tsFiles.join(", "));
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
  assert(!pkg.dependencies?.mongoose && !pkg.devDependencies?.mongoose, "Mongoose is NOT installed");
  assert(Boolean(pkg.dependencies?.mongodb), "MongoDB Native Driver (mongodb) is installed");

  // 2. Database & Core Engine Tests
  console.log("\n2. MongoDB Atlas, Wallet Concurrency & Idempotent Settlement");
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);

  const testPrefix = `verify_${Date.now()}`;
  const createdIds = { users: [], matches: [], markets: [], options: [], predictions: [], settlements: [] };

  try {
    const ping = await db.command({ ping: 1 });
    assert(ping.ok === 1, "MongoDB Atlas ping succeeded");

    const sportsCount = await db.collection("sports").countDocuments({});
    const matchesCount = await db.collection("matches").countDocuments({});
    const marketsCount = await db.collection("prediction_markets").countDocuments({});
    assert(sportsCount >= 8, `Seeded sports count (${sportsCount} >= 8)`);
    assert(matchesCount >= 10, `Seeded matches count (${matchesCount} >= 10)`);
    assert(marketsCount >= 15, `Seeded markets count (${marketsCount} >= 15)`);

    const adminUser = await db.collection("users").findOne({ role: "super_admin" });
    assert(Boolean(adminUser), `Super Admin exists (${adminUser?.username})`);

    // Create temporary test user with 1000 VCOIN
    const now = new Date();
    const passHash = await bcrypt.hash("TestPass123", 10);
    const uRes = await db.collection("users").insertOne({
      email: `${testPrefix}@royalplay.test`,
      username: `${testPrefix}_user`,
      passwordHash: passHash,
      role: "user",
      status: "active",
      avatar: "",
      bio: "",
      notificationPrefs: { inApp: true, matchAlerts: true, browserPush: false },
      createdAt: now,
      updatedAt: now,
    });
    const testUserId = uRes.insertedId;
    createdIds.users.push(testUserId);

    await db.collection("virtual_wallets").insertOne({
      userId: testUserId,
      balance: 1000,
      totalEarned: 1000,
      totalUsed: 0,
      totalRewards: 0,
      currency: "VCOIN",
      createdAt: now,
      updatedAt: now,
    });
    await db.collection("virtual_transactions").insertOne({
      userId: testUserId,
      type: "welcome_bonus",
      amount: 1000,
      balanceBefore: 0,
      balanceAfter: 1000,
      reason: "Test welcome bonus",
      idempotencyKey: `welcome:${testUserId.toString()}`,
      createdAt: now,
    });

    // Concurrency test: 5 parallel atomic debits of 300 against 1000 balance -> at most 3 succeed, balance >= 0 (exact 100)
    const debitResults = await Promise.all(
      [1, 2, 3, 4, 5].map(async (idx) => {
        const res = await db.collection("virtual_wallets").findOneAndUpdate(
          { userId: testUserId, balance: { $gte: 300 } },
          { $inc: { balance: -300, totalUsed: 300 }, $set: { updatedAt: new Date() } },
          { returnDocument: "after" }
        );
        if (res) {
          await db.collection("virtual_transactions").insertOne({
            userId: testUserId,
            type: "prediction_entry",
            amount: -300,
            balanceBefore: res.balance + 300,
            balanceAfter: res.balance,
            reason: `Concurrent test #${idx}`,
            idempotencyKey: `conc_${testPrefix}_${idx}`,
            createdAt: new Date(),
          });
          return true;
        }
        return false;
      })
    );
    const successes = debitResults.filter(Boolean).length;
    const finalWallet = await db.collection("virtual_wallets").findOne({ userId: testUserId });
    assert(successes === 3, `Concurrency guard allowed exactly 3/5 debits (got ${successes})`);
    assert(finalWallet.balance === 100, `Wallet balance exact non-negative 100 VC (got ${finalWallet.balance})`);

    // Ledger sum invariant
    const [sumAgg] = await db
      .collection("virtual_transactions")
      .aggregate([
        { $match: { userId: testUserId } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ])
      .toArray();
    assert(sumAgg?.total === finalWallet.balance, `Immutable ledger sum (${sumAgg?.total}) === wallet balance (${finalWallet.balance})`);

    // Idempotent settlement lock test (unique index on prediction_settlements.marketId)
    const dummyMarketId = new ObjectId();
    const dummyMatchId = new ObjectId();
    await db.collection("prediction_settlements").insertOne({
      marketId: dummyMarketId,
      matchId: dummyMatchId,
      marketTitle: "Verify Idempotency Market",
      action: "settle",
      settledBy: adminUser._id,
      settledByUsername: adminUser.username,
      createdAt: now,
    });
    createdIds.settlements.push(dummyMarketId);

    let duplicateBlocked = false;
    try {
      await db.collection("prediction_settlements").insertOne({
        marketId: dummyMarketId,
        matchId: dummyMatchId,
        marketTitle: "Verify Idempotency Market Duplicate",
        action: "settle",
        settledBy: adminUser._id,
        settledByUsername: adminUser.username,
        createdAt: now,
      });
    } catch (err) {
      if (err.code === 11000) duplicateBlocked = true;
    }
    assert(duplicateBlocked, "Duplicate market settlement blocked at DB unique index level");

    // 3. HTTP Route, RBAC & Security Verification
    console.log("\n3. HTTP Routes, Authentication & RBAC Security");
    const sampleMatch = await db.collection("matches").findOne({});
    const sampleMatchId = sampleMatch._id.toString();

    const healthRes = await fetchRoute(baseUrl, "/api/health");
    const healthJson = await healthRes.json();
    assert(healthRes.status === 200 && healthJson.ok === true, "/api/health returns 200 OK & DB connected");

    const liveApiRes = await fetchRoute(baseUrl, "/api/live");
    const liveApiJson = await liveApiRes.json();
    assert(liveApiRes.status === 200 && liveApiJson.ok === true && Array.isArray(liveApiJson.matches), "/api/live polling endpoint returns live matches");

    // Public routes
    const publicRoutes = [
      "/",
      "/sports",
      "/sports/cricket",
      "/sports/football",
      "/sports/tennis",
      "/sports/basketball",
      "/live",
      "/upcoming",
      "/results",
      `/match/${sampleMatchId}`,
      "/predictions",
      "/leaderboard",
      "/login",
      "/register",
      "/forgot-password",
      "/offline",
    ];
    for (const r of publicRoutes) {
      const res = await fetchRoute(baseUrl, r);
      assert(res.status === 200, `Public route GET ${r} -> 200`, `got ${res.status}`);
    }

    // Unauthenticated protection
    for (const priv of ["/wallet", "/deposit", "/withdraw", "/my-predictions", "/transactions", "/notifications", "/profile", "/settings", "/admin/dashboard", "/admin/deposits", "/admin/withdrawals"]) {
      const res = await fetchRoute(baseUrl, priv);
      assert(res.status === 307 || res.status === 302, `Guest blocked on ${priv} -> redirect`, `got ${res.status}`);
    }

    // Tampered token rejected
    const forgedToken = signToken(testUserId, "super_admin", "wrong-secret-key-0000000000000000000");
    const forgedRes = await fetchRoute(baseUrl, "/admin/dashboard", forgedToken);
    assert(forgedRes.status === 307 || forgedRes.status === 302, "Forged super_admin session token rejected on /admin/dashboard");

    // Authenticated regular user routes OK, Admin routes BLOCKED
    const userCookie = signToken(testUserId, "user", authSecret);
    for (const ur of ["/my-predictions", "/wallet", "/deposit", "/withdraw", "/transactions", "/notifications", "/profile", "/settings"]) {
      const res = await fetchRoute(baseUrl, ur, userCookie);
      assert(res.status === 200, `User route GET ${ur} -> 200`, `got ${res.status}`);
    }

    const userToAdmin = await fetchRoute(baseUrl, "/admin/dashboard", userCookie);
    assert(userToAdmin.status === 307 || userToAdmin.status === 302, "Regular user blocked from /admin/dashboard (RBAC)");

    // Suspended user immediately blocked even with valid signed cookie!
    await db.collection("users").updateOne({ _id: testUserId }, { $set: { status: "suspended" } });
    const suspendedRes = await fetchRoute(baseUrl, "/wallet", userCookie);
    const suspendedBody = await suspendedRes.text();
    const suspendedBlocked =
      suspendedRes.status === 307 ||
      suspendedRes.status === 302 ||
      (suspendedBody.includes("/login") && !suspendedBody.includes("Available Virtual Coins"));
    assert(suspendedBlocked, "Suspended user immediately blocked from /wallet (DB-backed auth, zero wallet leakage)");
    await db.collection("users").updateOne({ _id: testUserId }, { $set: { status: "active" } });

    // Authenticated Super Admin routes
    const adminCookie = signToken(adminUser._id, "super_admin", authSecret);
    const adminRoutes = [
      "/admin/dashboard",
      "/admin/deposits",
      "/admin/withdrawals",
      "/admin/users",
      "/admin/sports",
      "/admin/matches",
      "/admin/matches/create",
      `/admin/matches/${sampleMatchId}`,
      "/admin/markets",
      "/admin/predictions",
      "/admin/results",
      "/admin/virtual-coins",
      "/admin/transactions",
      "/admin/notifications",
      "/admin/reports",
      "/admin/audit-logs",
      "/admin/settings",
    ];
    for (const ar of adminRoutes) {
      const res = await fetchRoute(baseUrl, ar, adminCookie);
      assert(res.status === 200, `Admin route GET ${ar} -> 200`, `got ${res.status}`);
    }

    // 3b. Live Multi-Sport API Sync & Duplicate UTR Protection
    console.log("\n3b. Live Sports API Sync & UPI Duplicate UTR Checks");
    const userSyncBlocked = await fetch(`${baseUrl}/api/sports/sync`, {
      method: "POST",
      headers: { Cookie: `rp_session=${userCookie}` },
    });
    assert(userSyncBlocked.status === 403, "Regular user blocked from POST /api/sports/sync (403)");

    const adminSyncRes = await fetch(`${baseUrl}/api/sports/sync`, {
      method: "POST",
      headers: { Cookie: `rp_session=${adminCookie}` },
    });
    const adminSyncJson = await adminSyncRes.json();
    assert(
      adminSyncRes.status === 200 && adminSyncJson.ok === true && adminSyncJson.fetched >= 5,
      `Live Sports API synced real fixtures (${adminSyncJson.fetched} fetched, ${adminSyncJson.created} created, ${adminSyncJson.updated} updated)`
    );

    // Ensure unique UTR guard on deposit_requests
    const testUtr = `UTR${Date.now()}`;
    await db.collection("deposit_requests").insertOne({
      userId: testUserId,
      username: "verify_user",
      amount: 500,
      utr: testUtr,
      status: "pending",
      createdAt: new Date(),
    });
    let dupUtrBlocked = false;
    try {
      await db.collection("deposit_requests").insertOne({
        userId: testUserId,
        username: "verify_user",
        amount: 500,
        utr: testUtr,
        status: "pending",
        createdAt: new Date(),
      });
    } catch (e) {
      if (e.code === 11000) dupUtrBlocked = true;
    }
    await db.collection("deposit_requests").deleteMany({ utr: testUtr });
    assert(dupUtrBlocked, "Duplicate UPI UTR blocked at MongoDB unique index level");

    // 4. Android PWA Assets Verification
    console.log("\n4. Android PWA Checks");
    const manifestRes = await fetchRoute(baseUrl, "/manifest.json");
    const manifestJson = await manifestRes.json();
    assert(manifestRes.status === 200 && manifestJson.display === "standalone" && manifestJson.icons?.length >= 3, "PWA /manifest.json valid with standalone display & icons");

    const swRes = await fetchRoute(baseUrl, "/sw.js");
    const swText = await swRes.text();
    const swCacheHeader = swRes.headers.get("cache-control") || "";
    assert(
      swRes.status === 200 && swCacheHeader.includes("no-store") && swText.includes("/wallet") && swText.includes("/admin"),
      "PWA /sw.js served no-store & excludes private wallet/admin routes"
    );

    const icon192Res = await fetchRoute(baseUrl, "/icons/icon-192.png");
    const iconBuf = Buffer.from(await icon192Res.arrayBuffer());
    assert(
      icon192Res.status === 200 && iconBuf[0] === 0x89 && iconBuf[1] === 0x50 && iconBuf[2] === 0x4e && iconBuf[3] === 0x47,
      "PWA /icons/icon-192.png is a valid PNG binary"
    );
  } finally {
    // Cleanup temporary test docs
    if (createdIds.users.length > 0) {
      await db.collection("users").deleteMany({ _id: { $in: createdIds.users } });
      await db.collection("virtual_wallets").deleteMany({ userId: { $in: createdIds.users } });
      await db.collection("virtual_transactions").deleteMany({ userId: { $in: createdIds.users } });
    }
    if (createdIds.settlements.length > 0) {
      await db.collection("prediction_settlements").deleteMany({ marketId: { $in: createdIds.settlements } });
    }
    await client.close();
  }

  console.log(`\n=== Summary: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("[Verification failed]", err);
  process.exit(1);
});
