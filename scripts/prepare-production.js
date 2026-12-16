// Converts RoyalPlay MongoDB Atlas database from Demo Seed -> 100% Production Real
// Purges fake demo matches/users/announcements, updates settings to INR, and preserves real accounts & official API matches.
const fs = require("fs");
const path = require("path");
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
  if (!uri) throw new Error("Missing MONGODB_URI");

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db(dbName);
    const now = new Date();

    // 1. Purge fake demo matches & their markets/options/predictions
    const demoMatches = await db
      .collection("matches")
      .find({ dataSource: "demo" }, { projection: { _id: 1 } })
      .toArray();
    const demoMatchIds = demoMatches.map((m) => m._id);

    if (demoMatchIds.length > 0) {
      const [mDel, mkDel, optDel, pDel] = await Promise.all([
        db.collection("matches").deleteMany({ _id: { $in: demoMatchIds } }),
        db.collection("prediction_markets").deleteMany({ matchId: { $in: demoMatchIds } }),
        db.collection("market_options").deleteMany({ matchId: { $in: demoMatchIds } }),
        db.collection("predictions").deleteMany({ matchId: { $in: demoMatchIds } }),
      ]);
      console.log(
        `Removed demo fixtures: matches=${mDel.deletedCount}, markets=${mkDel.deletedCount}, options=${optDel.deletedCount}, predictions=${pDel.deletedCount}`
      );
    }

    // 2. Purge fake seeded demo users (*.demo@royalplay.app)
    const demoUsers = await db
      .collection("users")
      .find({ email: /\.demo@royalplay\.app$/i }, { projection: { _id: 1 } })
      .toArray();
    const demoUserIds = demoUsers.map((u) => u._id);
    if (demoUserIds.length > 0) {
      await Promise.all([
        db.collection("users").deleteMany({ _id: { $in: demoUserIds } }),
        db.collection("virtual_wallets").deleteMany({ userId: { $in: demoUserIds } }),
        db.collection("virtual_transactions").deleteMany({ userId: { $in: demoUserIds } }),
        db.collection("predictions").deleteMany({ userId: { $in: demoUserIds } }),
        db.collection("notifications").deleteMany({ userId: { $in: demoUserIds } }),
      ]);
      console.log(`Removed ${demoUserIds.length} fake demo accounts.`);
    }

    // 3. Clean Esports sport display name (remove "(Demo Arena)")
    await db
      .collection("sports")
      .updateOne({ slug: "esports" }, { $set: { name: "Esports", updatedAt: now } });

    // 4. Upgrade all existing wallets to INR currency & ensure lockedBalance fields exist
    await db.collection("virtual_wallets").updateMany(
      {},
      {
        $set: { currency: "INR", updatedAt: now },
      }
    );
    await db.collection("virtual_wallets").updateMany(
      { lockedBalance: { $exists: false } },
      { $set: { lockedBalance: 0, totalDeposited: 0, totalWithdrawn: 0 } }
    );

    // 5. Update application_settings to Production INR + UPI defaults
    await db.collection("application_settings").updateOne(
      { key: "global" },
      {
        $set: {
          welcomeBonus: 100,
          minPredictionPoints: 10,
          maxPredictionPoints: 25000,
          minDeposit: 100,
          maxDeposit: 100000,
          minWithdrawal: 200,
          maxWithdrawal: 50000,
          upiId: "royalplay@upi",
          upiMerchantName: "RoyalPlay Sports",
          upiInstructions:
            "Scan the QR or copy the UPI ID to pay via Google Pay, PhonePe, Paytm, or BHIM UPI. Then submit your exact ₹ amount and 12-digit UTR number for admin verification.",
          autoSyncSportsApi: true,
          currencyCode: "INR",
          currencySymbol: "₹",
          disclaimerText:
            "18+ Only. Play responsibly. UPI deposits and withdrawals are verified manually by administrators. Live sports fixtures are synced via official public sports feeds.",
          updatedAt: now,
        },
      },
      { upsert: true }
    );

    // 6. Replace demo announcements with clean production announcements
    await db.collection("announcements").deleteMany({});
    await db.collection("announcements").insertMany([
      {
        title: "Live Multi-Sport Fixtures Active",
        content:
          "Real-time fixtures and official scores across English Premier League, La Liga, Champions League, Serie A, Bundesliga, NBA, NHL, and Cricket are live on RoyalPlay.",
        category: "match",
        priority: 3,
        isActive: true,
        createdByUsername: "royaladmin",
        expiresAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        title: "Fast UPI Deposits & Verified INR Withdrawals",
        content:
          "Deposit via Google Pay, PhonePe, Paytm, or BHIM UPI using UTR verification and request withdrawals directly to your UPI ID or bank account.",
        category: "feature",
        priority: 2,
        isActive: true,
        createdByUsername: "royaladmin",
        expiresAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        title: "Install RoyalPlay Android PWA",
        content:
          "Tap Add to Home Screen in Chrome for an instant app-like dark sports experience with fast navigation.",
        category: "general",
        priority: 1,
        isActive: true,
        createdByUsername: "royaladmin",
        expiresAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const realMatches = await db.collection("matches").countDocuments({ dataSource: "official_api" });
    const totalUsers = await db.collection("users").countDocuments({});
    console.log(
      `Production DB ready! Official Sports API matches=${realMatches}, Users=${totalUsers} (Super Admin preserved).`
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("[prepare-production failed]", err);
  process.exit(1);
});
