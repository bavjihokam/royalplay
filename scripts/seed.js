// Development & Demonstration Seed Script for RoyalPlay (Idempotent)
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

const SPORTS_DATA = [
  { slug: "cricket", name: "Cricket", icon: "cricket", sortOrder: 1, licensedOnly: false },
  { slug: "football", name: "Football", icon: "football", sortOrder: 2, licensedOnly: false },
  { slug: "tennis", name: "Tennis", icon: "tennis", sortOrder: 3, licensedOnly: false },
  { slug: "basketball", name: "Basketball", icon: "basketball", sortOrder: 4, licensedOnly: false },
  { slug: "volleyball", name: "Volleyball", icon: "volleyball", sortOrder: 5, licensedOnly: false },
  { slug: "hockey", name: "Hockey", icon: "hockey", sortOrder: 6, licensedOnly: false },
  { slug: "badminton", name: "Badminton", icon: "badminton", sortOrder: 7, licensedOnly: false },
  { slug: "esports", name: "Esports (Demo Arena)", icon: "esports", sortOrder: 8, licensedOnly: true },
];

const LEAGUES_DATA = [
  { sportSlug: "cricket", slug: "cricket-premier-t20", name: "Royal Premier T20", country: "India", season: "2026" },
  { sportSlug: "cricket", slug: "cricket-world-series", name: "International ODI Series", country: "Global", season: "2026" },
  { sportSlug: "football", slug: "football-euro-champions", name: "European Champions Cup", country: "Europe", season: "2026/27" },
  { sportSlug: "football", slug: "football-premier-division", name: "Premier League Virtual", country: "England", season: "2026/27" },
  { sportSlug: "tennis", slug: "tennis-grand-open", name: "Royal Grand Open", country: "International", season: "2026" },
  { sportSlug: "basketball", slug: "basketball-pro-hoops", name: "Pro Hoops Championship", country: "USA", season: "2026/27" },
  { sportSlug: "volleyball", slug: "volleyball-nations-cup", name: "Nations Volley Cup", country: "Global", season: "2026" },
  { sportSlug: "hockey", slug: "hockey-pro-league", name: "World Hockey Pro", country: "Global", season: "2026" },
  { sportSlug: "badminton", slug: "badminton-super-tour", name: "Super 1000 Tour", country: "Asia", season: "2026" },
  { sportSlug: "esports", slug: "esports-virtual-masters", name: "Virtual Arena Masters", country: "Online", season: "2026" },
];

const TEAMS_DATA = [
  // Cricket
  { sportSlug: "cricket", slug: "cricket-mumbai-titans", name: "Mumbai Titans", shortName: "MUM", primaryColor: "#2775E8", country: "India" },
  { sportSlug: "cricket", slug: "cricket-chennai-kings", name: "Chennai Royals", shortName: "CHE", primaryColor: "#F5A623", country: "India" },
  { sportSlug: "cricket", slug: "cricket-bengaluru-strikers", name: "Bengaluru Strikers", shortName: "BLR", primaryColor: "#EF4444", country: "India" },
  { sportSlug: "cricket", slug: "cricket-kolkata-knights", name: "Kolkata Falcons", shortName: "KOL", primaryColor: "#8B5CF6", country: "India" },
  { sportSlug: "cricket", slug: "cricket-india-xi", name: "India XI", shortName: "IND", primaryColor: "#2775E8", country: "India" },
  { sportSlug: "cricket", slug: "cricket-australia-xi", name: "Australia XI", shortName: "AUS", primaryColor: "#18B978", country: "Australia" },
  // Football
  { sportSlug: "football", slug: "football-madrid-royals", name: "Madrid Royals", shortName: "MDR", primaryColor: "#E5E7EB", country: "Spain" },
  { sportSlug: "football", slug: "football-london-blues", name: "London Blues", shortName: "LON", primaryColor: "#2775E8", country: "England" },
  { sportSlug: "football", slug: "football-munich-wolves", name: "Munich Wolves", shortName: "MUN", primaryColor: "#EF4444", country: "Germany" },
  { sportSlug: "football", slug: "football-paris-stars", name: "Paris Stars", shortName: "PAR", primaryColor: "#3B82F6", country: "France" },
  // Tennis
  { sportSlug: "tennis", slug: "tennis-carlos-vega", name: "Carlos Vega", shortName: "CVE", primaryColor: "#18B978", country: "Spain" },
  { sportSlug: "tennis", slug: "tennis-jannik-nord", name: "Jannik Nord", shortName: "JNO", primaryColor: "#F5A623", country: "Italy" },
  { sportSlug: "tennis", slug: "tennis-alex-keller", name: "Alex Keller", shortName: "AKE", primaryColor: "#2775E8", country: "Germany" },
  { sportSlug: "tennis", slug: "tennis-daniil-volkov", name: "Daniil Volkov", shortName: "DVO", primaryColor: "#06B6D4", country: "Neutral" },
  // Basketball
  { sportSlug: "basketball", slug: "basketball-la-thunder", name: "LA Thunder", shortName: "LAT", primaryColor: "#8B5CF6", country: "USA" },
  { sportSlug: "basketball", slug: "basketball-boston-emerald", name: "Boston Emerald", shortName: "BOS", primaryColor: "#18B978", country: "USA" },
  { sportSlug: "basketball", slug: "basketball-miami-blaze", name: "Miami Blaze", shortName: "MIA", primaryColor: "#EF4444", country: "USA" },
  { sportSlug: "basketball", slug: "basketball-denver-peaks", name: "Denver Peaks", shortName: "DEN", primaryColor: "#F5A623", country: "USA" },
  // Volleyball, Hockey, Badminton, Esports
  { sportSlug: "volleyball", slug: "volleyball-brazil-spikers", name: "Brazil Spikers", shortName: "BRA", primaryColor: "#18B978", country: "Brazil" },
  { sportSlug: "volleyball", slug: "volleyball-poland-eagles", name: "Poland Eagles", shortName: "POL", primaryColor: "#EF4444", country: "Poland" },
  { sportSlug: "hockey", slug: "hockey-india-sticks", name: "India Blazers", shortName: "INB", primaryColor: "#2775E8", country: "India" },
  { sportSlug: "hockey", slug: "hockey-dutch-oranje", name: "Dutch Oranje", shortName: "NED", primaryColor: "#F97316", country: "Netherlands" },
  { sportSlug: "badminton", slug: "badminton-viktor-holm", name: "Viktor Holm", shortName: "VHO", primaryColor: "#EF4444", country: "Denmark" },
  { sportSlug: "badminton", slug: "badminton-lakshya-rao", name: "Lakshya Rao", shortName: "LRA", primaryColor: "#2775E8", country: "India" },
  { sportSlug: "esports", slug: "esports-nova-five", name: "Nova Five", shortName: "NV5", primaryColor: "#18B978", country: "Online" },
  { sportSlug: "esports", slug: "esports-apex-cyber", name: "Apex Cyber", shortName: "APX", primaryColor: "#8B5CF6", country: "Online" },
];

function buildMarkets(sportSlug, teamAName, teamBName) {
  if (sportSlug === "cricket") {
    return [
      {
        marketType: "match_winner",
        title: "Match Winner",
        options: [
          { code: "TEAM_A", label: teamAName, multiplier: 1.82 },
          { code: "TEAM_B", label: teamBName, multiplier: 1.98 },
        ],
      },
      {
        marketType: "team_runs_range",
        title: "First Innings Runs Range",
        options: [
          { code: "UNDER_160", label: "Under 160 Runs", multiplier: 2.35 },
          { code: "160_185", label: "160 - 185 Runs", multiplier: 1.9 },
          { code: "OVER_185", label: "Over 185 Runs", multiplier: 2.1 },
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
          { code: "TEAM_B_PP", label: `${teamBName} Powerplay`, multiplier: 1.92 },
        ],
      },
      {
        marketType: "virtual_over",
        title: "Next Featured Over Runs",
        options: [
          { code: "UNDER_8", label: "Under 8 Runs", multiplier: 1.95 },
          { code: "8_12", label: "8 - 12 Runs", multiplier: 2.15 },
          { code: "OVER_12", label: "13+ Runs", multiplier: 2.8 },
        ],
      },
    ];
  }
  if (sportSlug === "football") {
    return [
      {
        marketType: "match_winner_draw",
        title: "Match Result (1X2)",
        options: [
          { code: "TEAM_A", label: `${teamAName} Win`, multiplier: 2.05 },
          { code: "DRAW", label: "Draw", multiplier: 3.15 },
          { code: "TEAM_B", label: `${teamBName} Win`, multiplier: 2.5 },
        ],
      },
      {
        marketType: "total_goals_range",
        title: "Total Goals Range",
        options: [
          { code: "0_1", label: "0 - 1 Goals", multiplier: 2.65 },
          { code: "2_3", label: "2 - 3 Goals", multiplier: 1.85 },
          { code: "4_PLUS", label: "4+ Goals", multiplier: 2.45 },
        ],
      },
      {
        marketType: "both_teams_to_score",
        title: "Both Teams to Score",
        options: [
          { code: "YES", label: "Yes (BTTS)", multiplier: 1.72 },
          { code: "NO", label: "No", multiplier: 2.1 },
        ],
      },
    ];
  }
  if (sportSlug === "tennis") {
    return [
      {
        marketType: "match_winner",
        title: "Match Winner",
        options: [
          { code: "TEAM_A", label: teamAName, multiplier: 1.78 },
          { code: "TEAM_B", label: teamBName, multiplier: 2.05 },
        ],
      },
      {
        marketType: "set_winner",
        title: "Current / First Set Winner",
        options: [
          { code: "TEAM_A_SET", label: `${teamAName} Set`, multiplier: 1.85 },
          { code: "TEAM_B_SET", label: `${teamBName} Set`, multiplier: 1.95 },
        ],
      },
      {
        marketType: "total_games_range",
        title: "Total Games Range",
        options: [
          { code: "UNDER_21", label: "Under 21.5 Games", multiplier: 1.95 },
          { code: "22_25", label: "22 - 25 Games", multiplier: 2.2 },
          { code: "OVER_25", label: "26+ Games", multiplier: 2.4 },
        ],
      },
    ];
  }
  if (sportSlug === "basketball") {
    return [
      {
        marketType: "match_winner",
        title: "Match Winner",
        options: [
          { code: "TEAM_A", label: teamAName, multiplier: 1.88 },
          { code: "TEAM_B", label: teamBName, multiplier: 1.94 },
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
  }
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
        { code: "LOW", label: "Compact Match", multiplier: 2.1 },
        { code: "HIGH", label: "High Scoring", multiplier: 1.8 },
      ],
    },
  ];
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

    // 0. Ensure critical unique & compound indexes exist upfront
    await Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("users").createIndex({ username: 1 }, { unique: true }),
      db.collection("users").createIndex({ role: 1, status: 1 }),
      db.collection("sports").createIndex({ slug: 1 }, { unique: true }),
      db.collection("leagues").createIndex({ slug: 1 }, { unique: true }),
      db.collection("teams").createIndex({ slug: 1 }, { unique: true }),
      db.collection("matches").createIndex({ status: 1, startTime: 1 }),
      db.collection("matches").createIndex({ sportSlug: 1, status: 1 }),
      db.collection("matches").createIndex({ externalId: 1 }, { unique: true, sparse: true }),
      db.collection("deposit_requests").createIndex({ utr: 1 }, { unique: true, sparse: true }),
      db.collection("deposit_requests").createIndex({ status: 1, createdAt: -1 }),
      db.collection("withdrawal_requests").createIndex({ status: 1, createdAt: -1 }),
      db.collection("prediction_markets").createIndex({ matchId: 1, sortOrder: 1 }),
      db.collection("market_options").createIndex({ marketId: 1, sortOrder: 1 }),
      db.collection("predictions").createIndex({ userId: 1, createdAt: -1 }),
      db.collection("predictions").createIndex({ marketId: 1, status: 1 }),
      db.collection("predictions").createIndex({ idempotencyKey: 1 }, { unique: true, sparse: true }),
      db.collection("virtual_wallets").createIndex({ userId: 1 }, { unique: true }),
      db.collection("virtual_transactions").createIndex({ userId: 1, createdAt: -1 }),
      db.collection("virtual_transactions").createIndex({ idempotencyKey: 1 }, { unique: true, sparse: true }),
      db.collection("prediction_settlements").createIndex({ marketId: 1 }, { unique: true }),
      db.collection("prediction_settlements").createIndex({ matchId: 1, createdAt: -1 }),
      db.collection("notifications").createIndex({ userId: 1, isRead: 1, createdAt: -1 }),
      db.collection("announcements").createIndex({ isActive: 1, createdAt: -1 }),
      db.collection("admin_logs").createIndex({ createdAt: -1 }),
      db.collection("application_settings").createIndex({ key: 1 }, { unique: true }),
    ]);

    // 1. Application Settings
    await db.collection("application_settings").updateOne(
      { key: "global" },
      {
        $setOnInsert: {
          key: "global",
          welcomeBonus: 1000,
          minPredictionPoints: 10,
          maxPredictionPoints: 5000,
          allowRegistrations: true,
          maintenanceMode: false,
          showDemoBanner: true,
          leaderboardEnabled: true,
          platformName: "RoyalPlay",
          disclaimerText:
            "RoyalPlay is an entertainment-only virtual sports prediction simulation. Virtual coins have zero monetary value and cannot be bought, withdrawn, or exchanged for money or prizes.",
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true }
    );

    // 2. Sports
    const sportMap = {};
    for (const s of SPORTS_DATA) {
      await db.collection("sports").updateOne(
        { slug: s.slug },
        {
          $setOnInsert: {
            ...s,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true }
      );
      sportMap[s.slug] = await db.collection("sports").findOne({ slug: s.slug });
    }

    // 3. Leagues
    const leagueMap = {};
    for (const l of LEAGUES_DATA) {
      const sport = sportMap[l.sportSlug];
      await db.collection("leagues").updateOne(
        { slug: l.slug },
        {
          $setOnInsert: {
            sportId: sport._id,
            sportSlug: sport.slug,
            sportName: sport.name,
            name: l.name,
            slug: l.slug,
            country: l.country,
            season: l.season,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true }
      );
      leagueMap[l.slug] = await db.collection("leagues").findOne({ slug: l.slug });
    }

    // 4. Teams
    const teamMap = {};
    for (const t of TEAMS_DATA) {
      const sport = sportMap[t.sportSlug];
      await db.collection("teams").updateOne(
        { slug: t.slug },
        {
          $setOnInsert: {
            sportId: sport._id,
            sportSlug: sport.slug,
            sportName: sport.name,
            name: t.name,
            shortName: t.shortName,
            slug: t.slug,
            logoUrl: "",
            primaryColor: t.primaryColor,
            country: t.country,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true }
      );
      teamMap[t.slug] = await db.collection("teams").findOne({ slug: t.slug });
    }

    // 5. Matches (seed only if empty so admin edits persist cleanly)
    const existingMatchCount = await db.collection("matches").countDocuments({});
    if (existingMatchCount === 0) {
      const hr = 3600 * 1000;
      const matchesSpec = [
        {
          sportSlug: "cricket",
          leagueSlug: "cricket-premier-t20",
          teamASlug: "cricket-mumbai-titans",
          teamBSlug: "cricket-chennai-kings",
          startTime: new Date(Date.now() - 45 * 60 * 1000),
          status: "live",
          isFeatured: true,
          dataSource: "demo",
          venue: "Wankhede Virtual Arena",
          score: { teamA: "148/4 (15.2)", teamB: "Yet to bat", period: "1st Innings", clock: "15.2 Ov", detail: "CRR 9.65 | Partnership 46 (24)" },
          stats: { "Run Rate": "9.65", "Boundaries": "14x4, 7x6", "Powerplay": "58/1", "Pitch": "Batting Friendly" },
        },
        {
          sportSlug: "football",
          leagueSlug: "football-euro-champions",
          teamASlug: "football-madrid-royals",
          teamBSlug: "football-london-blues",
          startTime: new Date(Date.now() - 62 * 60 * 1000),
          status: "live",
          isFeatured: true,
          dataSource: "demo",
          venue: "Estadio Royal",
          score: { teamA: "2", teamB: "1", period: "2nd Half", clock: "64'", detail: "High-tempo attack in second half" },
          stats: { "Possession": "56% - 44%", "Shots on Target": "7 - 4", "Corners": "6 - 3", "xG Sim": "2.18 - 1.32" },
        },
        {
          sportSlug: "tennis",
          leagueSlug: "tennis-grand-open",
          teamASlug: "tennis-carlos-vega",
          teamBSlug: "tennis-jannik-nord",
          startTime: new Date(Date.now() - 50 * 60 * 1000),
          status: "live",
          isFeatured: true,
          dataSource: "demo",
          venue: "Center Court",
          score: { teamA: "6-4, 3-2", teamB: "4-6, 2-3", period: "Set 2", clock: "30-15", detail: "Vega serving in Game 6" },
          stats: { "Aces": "8 - 6", "1st Serve %": "71% - 67%", "Break Points": "2/5 - 1/3", "Surface": "Hard Court" },
        },
        {
          sportSlug: "basketball",
          leagueSlug: "basketball-pro-hoops",
          teamASlug: "basketball-la-thunder",
          teamBSlug: "basketball-boston-emerald",
          startTime: new Date(Date.now() - 35 * 60 * 1000),
          status: "live",
          isFeatured: true,
          dataSource: "demo",
          venue: "Crypto Dome Arena",
          score: { teamA: "78", teamB: "74", period: "Q3", clock: "04:18", detail: "Thunder on an 8-2 run" },
          stats: { "3PT Made": "11 - 9", "Rebounds": "34 - 31", "Assists": "21 - 19", "FG%": "49% - 46%" },
        },
        {
          sportSlug: "cricket",
          leagueSlug: "cricket-world-series",
          teamASlug: "cricket-india-xi",
          teamBSlug: "cricket-australia-xi",
          startTime: new Date(Date.now() + 2 * hr),
          status: "upcoming",
          isFeatured: true,
          dataSource: "demo",
          venue: "Melbourne Oval Sim",
          score: { teamA: "0", teamB: "0", period: "Pre-Match", clock: "", detail: "Toss in 90 mins" },
          stats: { "Format": "ODI 50 Overs", "Weather": "Clear 23C" },
        },
        {
          sportSlug: "football",
          leagueSlug: "football-premier-division",
          teamASlug: "football-munich-wolves",
          teamBSlug: "football-paris-stars",
          startTime: new Date(Date.now() + 4 * hr),
          status: "upcoming",
          isFeatured: false,
          dataSource: "demo",
          venue: "Allianz Virtual Park",
          score: { teamA: "0", teamB: "0", period: "Scheduled", clock: "", detail: "Lineups expected 1h before kickoff" },
          stats: { "Format": "90 Min Regulation" },
        },
        {
          sportSlug: "tennis",
          leagueSlug: "tennis-grand-open",
          teamASlug: "tennis-alex-keller",
          teamBSlug: "tennis-daniil-volkov",
          startTime: new Date(Date.now() + 5 * hr),
          status: "upcoming",
          isFeatured: false,
          dataSource: "demo",
          venue: "Grandstand Court 1",
          score: { teamA: "0", teamB: "0", period: "Scheduled", clock: "", detail: "Best of 3 Sets" },
          stats: { "Surface": "Hard Court" },
        },
        {
          sportSlug: "basketball",
          leagueSlug: "basketball-pro-hoops",
          teamASlug: "basketball-miami-blaze",
          teamBSlug: "basketball-denver-peaks",
          startTime: new Date(Date.now() + 6 * hr),
          status: "upcoming",
          isFeatured: false,
          dataSource: "demo",
          venue: "Mile High Pavilion",
          score: { teamA: "0", teamB: "0", period: "Scheduled", clock: "", detail: "4 Quarters x 12 min" },
          stats: { "Conference": "Inter-Conference" },
        },
        {
          sportSlug: "volleyball",
          leagueSlug: "volleyball-nations-cup",
          teamASlug: "volleyball-brazil-spikers",
          teamBSlug: "volleyball-poland-eagles",
          startTime: new Date(Date.now() + 7 * hr),
          status: "upcoming",
          isFeatured: false,
          dataSource: "demo",
          venue: "Rio Indoor Arena",
          score: { teamA: "0", teamB: "0", period: "Scheduled", clock: "", detail: "Best of 5 Sets" },
          stats: { "Format": "Indoor 6v6" },
        },
        {
          sportSlug: "hockey",
          leagueSlug: "hockey-pro-league",
          teamASlug: "hockey-india-sticks",
          teamBSlug: "hockey-dutch-oranje",
          startTime: new Date(Date.now() + 9 * hr),
          status: "upcoming",
          isFeatured: false,
          dataSource: "demo",
          venue: "Kalinga Turf Sim",
          score: { teamA: "0", teamB: "0", period: "Scheduled", clock: "", detail: "4 Quarters x 15 min" },
          stats: { "Surface": "Water Turf" },
        },
        {
          sportSlug: "badminton",
          leagueSlug: "badminton-super-tour",
          teamASlug: "badminton-viktor-holm",
          teamBSlug: "badminton-lakshya-rao",
          startTime: new Date(Date.now() + 11 * hr),
          status: "upcoming",
          isFeatured: false,
          dataSource: "demo",
          venue: "Kuala Lumpur Hall",
          score: { teamA: "0", teamB: "0", period: "Scheduled", clock: "", detail: "Men's Singles Semifinal" },
          stats: { "Format": "Best of 3 Games" },
        },
        {
          sportSlug: "esports",
          leagueSlug: "esports-virtual-masters",
          teamASlug: "esports-nova-five",
          teamBSlug: "esports-apex-cyber",
          startTime: new Date(Date.now() + 12 * hr),
          status: "upcoming",
          isFeatured: false,
          dataSource: "demo",
          venue: "Digital Arena Server",
          score: { teamA: "0", teamB: "0", period: "Scheduled", clock: "", detail: "Demo Bo3 Exhibition" },
          stats: { "Mode": "Licensed Demo Exhibition" },
        },
        // Completed Matches for Recent Results & Leaderboard
        {
          sportSlug: "cricket",
          leagueSlug: "cricket-premier-t20",
          teamASlug: "cricket-bengaluru-strikers",
          teamBSlug: "cricket-kolkata-knights",
          startTime: new Date(Date.now() - 8 * hr),
          status: "completed",
          isFeatured: false,
          dataSource: "demo",
          venue: "Chinnaswamy Sim Park",
          score: { teamA: "194/6 (20)", teamB: "181/8 (20)", period: "Final", clock: "FT", detail: "Bengaluru Strikers won by 13 runs" },
          stats: { "Total Wickets": "14", "Player of Match": "R. Sharma Sim (74 off 42)" },
        },
        {
          sportSlug: "football",
          leagueSlug: "football-euro-champions",
          teamASlug: "football-london-blues",
          teamBSlug: "football-paris-stars",
          startTime: new Date(Date.now() - 12 * hr),
          status: "completed",
          isFeatured: false,
          dataSource: "demo",
          venue: "Stamford Virtual Bridge",
          score: { teamA: "3", teamB: "2", period: "Full Time", clock: "90+4'", detail: "London Blues edged a 5-goal thriller" },
          stats: { "Possession": "51% - 49%", "Shots": "16 - 14" },
        },
      ];

      for (const spec of matchesSpec) {
        const sport = sportMap[spec.sportSlug];
        const league = leagueMap[spec.leagueSlug];
        const teamA = teamMap[spec.teamASlug];
        const teamB = teamMap[spec.teamBSlug];

        const matchRes = await db.collection("matches").insertOne({
          sportId: sport._id,
          sportSlug: sport.slug,
          sportName: sport.name,
          leagueId: league._id,
          leagueName: league.name,
          teamAId: teamA._id,
          teamBId: teamB._id,
          teamA: {
            id: teamA._id.toString(),
            name: teamA.name,
            shortName: teamA.shortName,
            logoUrl: teamA.logoUrl || "",
            primaryColor: teamA.primaryColor,
          },
          teamB: {
            id: teamB._id.toString(),
            name: teamB.name,
            shortName: teamB.shortName,
            logoUrl: teamB.logoUrl || "",
            primaryColor: teamB.primaryColor,
          },
          startTime: spec.startTime,
          status: spec.status,
          isFeatured: spec.isFeatured,
          dataSource: spec.dataSource,
          venue: spec.venue,
          marketsOpen: spec.status === "live" || spec.status === "upcoming",
          score: spec.score,
          stats: spec.stats,
          lastUpdatedAt: now,
          createdAt: now,
          updatedAt: now,
        });

        const marketTemplates = buildMarkets(sport.slug, teamA.name, teamB.name);
        for (let i = 0; i < marketTemplates.length; i++) {
          const tpl = marketTemplates[i];
          const isCompleted = spec.status === "completed";
          const mkRes = await db.collection("prediction_markets").insertOne({
            matchId: matchRes.insertedId,
            sportSlug: sport.slug,
            marketType: tpl.marketType,
            title: tpl.title,
            status: isCompleted ? "settled" : "open",
            winningOptionId: null,
            sortOrder: i + 1,
            createdAt: now,
            updatedAt: now,
          });

          const optDocs = tpl.options.map((o, idx) => ({
            marketId: mkRes.insertedId,
            matchId: matchRes.insertedId,
            code: o.code,
            label: o.label,
            multiplier: o.multiplier,
            sortOrder: idx + 1,
            isWinner: isCompleted && idx === 0,
            createdAt: now,
            updatedAt: now,
          }));
          const insOpts = await db.collection("market_options").insertMany(optDocs);
          if (isCompleted) {
            await db.collection("prediction_markets").updateOne(
              { _id: mkRes.insertedId },
              { $set: { winningOptionId: insOpts.insertedIds[0], settledAt: now } }
            );
          }
        }
      }
    }

    // 6. Demo Predictors (so Leaderboard & Analytics have live demonstration records)
    const demoUsers = [
      { email: "arjun.demo@royalplay.app", username: "ArjunPro", balance: 2450, earned: 3250, used: 800, rewards: 2250, wins: 7, losses: 2 },
      { email: "meera.demo@royalplay.app", username: "MeeraStats", balance: 1980, earned: 2680, used: 700, rewards: 1680, wins: 6, losses: 2 },
      { email: "rohan.demo@royalplay.app", username: "RohanXI", balance: 1620, earned: 2220, used: 600, rewards: 1220, wins: 4, losses: 2 },
      { email: "sara.demo@royalplay.app", username: "SaraStriker", balance: 1410, earned: 1910, used: 500, rewards: 910, wins: 3, losses: 2 },
    ];

    const completedMatch = await db.collection("matches").findOne({ status: "completed" });
    const completedMarket = completedMatch
      ? await db.collection("prediction_markets").findOne({ matchId: completedMatch._id })
      : null;
    const completedOptions = completedMarket
      ? await db.collection("market_options").find({ marketId: completedMarket._id }).toArray()
      : [];

    const demoPassHash = await bcrypt.hash("DemoUser@123", 10);

    for (const du of demoUsers) {
      let user = await db.collection("users").findOne({ email: du.email });
      if (!user) {
        const uRes = await db.collection("users").insertOne({
          email: du.email,
          username: du.username,
          passwordHash: demoPassHash,
          role: "user",
          status: "active",
          avatar: "",
          bio: "Demo sports prediction enthusiast",
          emailVerified: true,
          notificationPrefs: { inApp: true, matchAlerts: true, browserPush: false },
          lastLoginAt: now,
          createdAt: new Date(Date.now() - 5 * 86400 * 1000),
          updatedAt: now,
        });
        user = { _id: uRes.insertedId, username: du.username };

        await db.collection("virtual_wallets").insertOne({
          userId: user._id,
          balance: du.balance,
          totalEarned: du.earned,
          totalUsed: du.used,
          totalRewards: du.rewards,
          currency: "VCOIN",
          createdAt: now,
          updatedAt: now,
        });

        await db.collection("virtual_transactions").insertOne({
          userId: user._id,
          type: "welcome_bonus",
          amount: 1000,
          balanceBefore: 0,
          balanceAfter: 1000,
          referenceType: "registration",
          referenceId: user._id.toString(),
          reason: "RoyalPlay Welcome Bonus (Virtual Entertainment Coins)",
          performedBy: null,
          idempotencyKey: `welcome:${user._id.toString()}`,
          createdAt: new Date(Date.now() - 5 * 86400 * 1000),
        });

        if (completedMatch && completedMarket && completedOptions.length >= 2) {
          const preds = [];
          for (let w = 0; w < du.wins; w++) {
            const pts = 100;
            const mult = completedOptions[0].multiplier;
            const rew = Math.round(pts * mult * 100) / 100;
            preds.push({
              userId: user._id,
              username: du.username,
              matchId: completedMatch._id,
              sportSlug: completedMatch.sportSlug,
              marketId: completedMarket._id,
              optionId: completedOptions[0]._id,
              points: pts,
              multiplier: mult,
              potentialReward: rew,
              netResult: Math.round((rew - pts) * 100) / 100,
              status: "won",
              matchTitle: `${completedMatch.teamA.name} vs ${completedMatch.teamB.name}`,
              sportName: completedMatch.sportName,
              leagueName: completedMatch.leagueName,
              marketTitle: completedMarket.title,
              optionLabel: completedOptions[0].label,
              settledAt: now,
              settlementId: null,
              createdAt: new Date(Date.now() - (w + 1) * 3600 * 1000),
              updatedAt: now,
            });
          }
          for (let l = 0; l < du.losses; l++) {
            const pts = 80;
            const mult = completedOptions[1].multiplier;
            const rew = Math.round(pts * mult * 100) / 100;
            preds.push({
              userId: user._id,
              username: du.username,
              matchId: completedMatch._id,
              sportSlug: completedMatch.sportSlug,
              marketId: completedMarket._id,
              optionId: completedOptions[1]._id,
              points: pts,
              multiplier: mult,
              potentialReward: rew,
              netResult: Math.round((rew - pts) * 100) / 100,
              status: "lost",
              matchTitle: `${completedMatch.teamA.name} vs ${completedMatch.teamB.name}`,
              sportName: completedMatch.sportName,
              leagueName: completedMatch.leagueName,
              marketTitle: completedMarket.title,
              optionLabel: completedOptions[1].label,
              settledAt: now,
              settlementId: null,
              createdAt: new Date(Date.now() - (l + 2) * 3600 * 1000),
              updatedAt: now,
            });
          }
          if (preds.length > 0) {
            await db.collection("predictions").insertMany(preds);
          }
        }
      }
    }

    // 7. Announcements
    const annCount = await db.collection("announcements").countDocuments({});
    if (annCount === 0) {
      await db.collection("announcements").insertMany([
        {
          title: "Welcome to RoyalPlay Virtual Sports Arena",
          content:
            "Every new account receives 1,000 Virtual Coins to predict Cricket, Football, Tennis, Basketball & more. Strictly entertainment simulation — no real money involved.",
          category: "welcome",
          priority: 3,
          isActive: true,
          createdByUsername: "royaladmin",
          expiresAt: null,
          createdAt: now,
          updatedAt: now,
        },
        {
          title: "Live T20 & Champions Cup Markets Open",
          content:
            "Jump into Live Matches to test your sports intuition across Match Winner, Runs Range, Goals Range, and Over Predictions with instant virtual settlements.",
          category: "match",
          priority: 2,
          isActive: true,
          createdByUsername: "royaladmin",
          expiresAt: null,
          createdAt: now,
          updatedAt: now,
        },
        {
          title: "Install RoyalPlay on Android (PWA)",
          content:
            "Tap Install App in your browser menu for a native full-screen dark sports experience with fast navigation and offline fallback.",
          category: "feature",
          priority: 1,
          isActive: true,
          createdByUsername: "royaladmin",
          expiresAt: null,
          createdAt: now,
          updatedAt: now,
        },
      ]);
    }

    console.log("RoyalPlay seed completed cleanly!");
    console.log("Demo predictor login: arjun.demo@royalplay.app / DemoUser@123");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("[seed failed]", err);
  process.exit(1);
});
