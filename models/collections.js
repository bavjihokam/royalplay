export const COLLECTIONS = {
  USERS: "users",
  SPORTS: "sports",
  LEAGUES: "leagues",
  TEAMS: "teams",
  MATCHES: "matches",
  PREDICTION_MARKETS: "prediction_markets",
  MARKET_OPTIONS: "market_options",
  PREDICTIONS: "predictions",
  VIRTUAL_WALLETS: "virtual_wallets",
  VIRTUAL_TRANSACTIONS: "virtual_transactions",
  DEPOSIT_REQUESTS: "deposit_requests",
  WITHDRAWAL_REQUESTS: "withdrawal_requests",
  PREDICTION_SETTLEMENTS: "prediction_settlements",
  NOTIFICATIONS: "notifications",
  ANNOUNCEMENTS: "announcements",
  ADMIN_LOGS: "admin_logs",
  APPLICATION_SETTINGS: "application_settings",
};

export const ROLES = {
  USER: "user",
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
};

export const USER_STATUS = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
};

export const MATCH_STATUS = {
  UPCOMING: "upcoming",
  LIVE: "live",
  PAUSED: "paused",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

export const MARKET_STATUS = {
  OPEN: "open",
  CLOSED: "closed",
  SETTLED: "settled",
  VOIDED: "voided",
};

export const PREDICTION_STATUS = {
  PENDING: "pending",
  WON: "won",
  LOST: "lost",
  VOIDED: "voided",
};

export const TRANSACTION_TYPES = {
  DEPOSIT: "deposit",
  WITHDRAWAL_HOLD: "withdrawal_hold",
  WITHDRAWAL_COMPLETED: "withdrawal_completed",
  WITHDRAWAL_REFUND: "withdrawal_refund",
  WELCOME_BONUS: "welcome_bonus",
  PREDICTION_ENTRY: "prediction_entry",
  PREDICTION_REWARD: "prediction_reward",
  PREDICTION_REFUND: "prediction_refund",
  ADMIN_ADJUSTMENT: "admin_adjustment",
};

export const PAYMENT_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

export const DATA_SOURCES = {
  DEMO: "demo",
  ADMIN_MANAGED: "admin_managed",
  OFFICIAL_API: "official_api",
};

export const DEFAULT_SETTINGS = {
  key: "global",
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
  allowRegistrations: true,
  maintenanceMode: false,
  showDemoBanner: true,
  leaderboardEnabled: true,
  platformName: "RoyalPlay",
  currencyCode: "INR",
  currencySymbol: "₹",
  disclaimerText:
    "18+ Only. Play responsibly. UPI deposits and withdrawals are verified manually by administrators. Live sports fixtures are synced via official public sports feeds.",
};

export function buildDefaultMarketsForSport(sportSlug, teamAName, teamBName) {
  switch (sportSlug) {
    case "cricket":
      return [
        {
          marketType: "match_winner",
          title: "Match Winner",
          options: [
            { code: "TEAM_A", label: teamAName, multiplier: 1.85 },
            { code: "TEAM_B", label: teamBName, multiplier: 1.95 },
          ],
        },
        {
          marketType: "team_runs_range",
          title: "First Innings Team Runs Range",
          options: [
            { code: "UNDER_150", label: "Under 150 Runs", multiplier: 2.3 },
            { code: "150_180", label: "150 - 180 Runs", multiplier: 1.9 },
            { code: "OVER_180", label: "Over 180 Runs", multiplier: 2.15 },
          ],
        },
        {
          marketType: "total_wickets_range",
          title: "Total Match Wickets Range",
          options: [
            { code: "0_10", label: "0 - 10 Wickets", multiplier: 2.4 },
            { code: "11_14", label: "11 - 14 Wickets", multiplier: 1.85 },
            { code: "15_PLUS", label: "15+ Wickets", multiplier: 2.25 },
          ],
        },
        {
          marketType: "top_scoring_team",
          title: "Top Scoring Team (Powerplay)",
          options: [
            { code: "TEAM_A_PP", label: `${teamAName} Powerplay`, multiplier: 1.9 },
            { code: "TEAM_B_PP", label: `${teamBName} Powerplay`, multiplier: 1.9 },
          ],
        },
        {
          marketType: "virtual_over",
          title: "Next Featured Over Runs",
          options: [
            { code: "UNDER_8", label: "Under 8 Runs", multiplier: 1.95 },
            { code: "8_12", label: "8 - 12 Runs", multiplier: 2.1 },
            { code: "OVER_12", label: "13+ Runs", multiplier: 2.75 },
          ],
        },
      ];
    case "football":
      return [
        {
          marketType: "match_winner_draw",
          title: "Match Result (1X2)",
          options: [
            { code: "TEAM_A", label: `${teamAName} Win`, multiplier: 2.1 },
            { code: "DRAW", label: "Draw", multiplier: 3.1 },
            { code: "TEAM_B", label: `${teamBName} Win`, multiplier: 2.45 },
          ],
        },
        {
          marketType: "total_goals_range",
          title: "Total Goals Range",
          options: [
            { code: "0_1", label: "0 - 1 Goals", multiplier: 2.6 },
            { code: "2_3", label: "2 - 3 Goals", multiplier: 1.85 },
            { code: "4_PLUS", label: "4+ Goals", multiplier: 2.4 },
          ],
        },
        {
          marketType: "both_teams_to_score",
          title: "Both Teams to Score",
          options: [
            { code: "YES", label: "Yes (BTTS)", multiplier: 1.75 },
            { code: "NO", label: "No", multiplier: 2.05 },
          ],
        },
      ];
    case "tennis":
      return [
        {
          marketType: "match_winner",
          title: "Match Winner",
          options: [
            { code: "TEAM_A", label: teamAName, multiplier: 1.8 },
            { code: "TEAM_B", label: teamBName, multiplier: 2.0 },
          ],
        },
        {
          marketType: "set_winner",
          title: "First Set Winner",
          options: [
            { code: "TEAM_A_S1", label: `${teamAName} Set 1`, multiplier: 1.85 },
            { code: "TEAM_B_S1", label: `${teamBName} Set 1`, multiplier: 1.95 },
          ],
        },
        {
          marketType: "total_games_range",
          title: "Total Games Range",
          options: [
            { code: "UNDER_21", label: "Under 21.5 Games", multiplier: 1.95 },
            { code: "22_25", label: "22 - 25 Games", multiplier: 2.2 },
            { code: "OVER_25", label: "26+ Games", multiplier: 2.35 },
          ],
        },
      ];
    case "basketball":
      return [
        {
          marketType: "match_winner",
          title: "Match Winner",
          options: [
            { code: "TEAM_A", label: teamAName, multiplier: 1.88 },
            { code: "TEAM_B", label: teamBName, multiplier: 1.92 },
          ],
        },
        {
          marketType: "total_points_range",
          title: "Total Points Range",
          options: [
            { code: "UNDER_210", label: "Under 210.5 Pts", multiplier: 2.1 },
            { code: "211_228", label: "211 - 228 Pts", multiplier: 1.9 },
            { code: "OVER_228", label: "229+ Pts", multiplier: 2.05 },
          ],
        },
      ];
    default:
      return [
        {
          marketType: "match_winner",
          title: "Match Winner",
          options: [
            { code: "TEAM_A", label: teamAName, multiplier: 1.85 },
            { code: "TEAM_B", label: teamBName, multiplier: 1.95 },
          ],
        },
        {
          marketType: "total_score_range",
          title: "Total Score Range",
          options: [
            { code: "LOW", label: "Low Scoring", multiplier: 2.15 },
            { code: "HIGH", label: "High Scoring", multiplier: 1.8 },
          ],
        },
      ];
  }
}

let indexesInitialized = false;

export async function ensureIndexes(db) {
  if (indexesInitialized) return;
  indexesInitialized = true;
  try {
    await Promise.all([
      db.collection(COLLECTIONS.USERS).createIndex({ email: 1 }, { unique: true }),
      db.collection(COLLECTIONS.USERS).createIndex({ username: 1 }, { unique: true }),
      db.collection(COLLECTIONS.USERS).createIndex({ role: 1, status: 1 }),
      db.collection(COLLECTIONS.SPORTS).createIndex({ slug: 1 }, { unique: true }),
      db.collection(COLLECTIONS.LEAGUES).createIndex({ slug: 1 }, { unique: true }),
      db.collection(COLLECTIONS.LEAGUES).createIndex({ sportId: 1 }),
      db.collection(COLLECTIONS.TEAMS).createIndex({ slug: 1 }, { unique: true }),
      db.collection(COLLECTIONS.TEAMS).createIndex({ sportId: 1 }),
      db.collection(COLLECTIONS.MATCHES).createIndex({ status: 1, startTime: 1 }),
      db.collection(COLLECTIONS.MATCHES).createIndex({ sportSlug: 1, status: 1 }),
      db.collection(COLLECTIONS.MATCHES).createIndex({ isFeatured: 1, status: 1 }),
      db.collection(COLLECTIONS.MATCHES).createIndex(
        { externalId: 1 },
        { unique: true, sparse: true }
      ),
      db.collection(COLLECTIONS.DEPOSIT_REQUESTS).createIndex(
        { utr: 1 },
        { unique: true, sparse: true }
      ),
      db.collection(COLLECTIONS.DEPOSIT_REQUESTS).createIndex({ status: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.DEPOSIT_REQUESTS).createIndex({ userId: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.WITHDRAWAL_REQUESTS).createIndex({ status: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.WITHDRAWAL_REQUESTS).createIndex({ userId: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.PREDICTION_MARKETS).createIndex({ matchId: 1, sortOrder: 1 }),
      db.collection(COLLECTIONS.PREDICTION_MARKETS).createIndex({ status: 1 }),
      db.collection(COLLECTIONS.MARKET_OPTIONS).createIndex({ marketId: 1, sortOrder: 1 }),
      db.collection(COLLECTIONS.MARKET_OPTIONS).createIndex({ matchId: 1 }),
      db.collection(COLLECTIONS.PREDICTIONS).createIndex({ userId: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.PREDICTIONS).createIndex({ marketId: 1, status: 1 }),
      db.collection(COLLECTIONS.PREDICTIONS).createIndex({ matchId: 1, status: 1 }),
      db.collection(COLLECTIONS.PREDICTIONS).createIndex(
        { idempotencyKey: 1 },
        { unique: true, sparse: true }
      ),
      db.collection(COLLECTIONS.VIRTUAL_WALLETS).createIndex({ userId: 1 }, { unique: true }),
      db.collection(COLLECTIONS.VIRTUAL_TRANSACTIONS).createIndex({ userId: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.VIRTUAL_TRANSACTIONS).createIndex({ type: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.VIRTUAL_TRANSACTIONS).createIndex(
        { idempotencyKey: 1 },
        { unique: true, sparse: true }
      ),
      db.collection(COLLECTIONS.PREDICTION_SETTLEMENTS).createIndex(
        { marketId: 1 },
        { unique: true }
      ),
      db.collection(COLLECTIONS.PREDICTION_SETTLEMENTS).createIndex({ matchId: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.NOTIFICATIONS).createIndex({ userId: 1, isRead: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.ANNOUNCEMENTS).createIndex({ isActive: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.ADMIN_LOGS).createIndex({ createdAt: -1 }),
      db.collection(COLLECTIONS.ADMIN_LOGS).createIndex({ adminId: 1, createdAt: -1 }),
      db.collection(COLLECTIONS.APPLICATION_SETTINGS).createIndex({ key: 1 }, { unique: true }),
    ]);
  } catch (err) {
    indexesInitialized = false;
    console.error("[RoyalPlay ensureIndexes warning]", err?.message || err);
  }
}
