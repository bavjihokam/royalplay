import { getDb } from "@/lib/mongodb";
import {
  COLLECTIONS,
  DATA_SOURCES,
  MATCH_STATUS,
  MARKET_STATUS,
  buildDefaultMarketsForSport,
  ensureIndexes,
} from "@/models/collections";
import { slugify } from "@/lib/utils";
import { emitRealtimeEvent } from "@/lib/realtime";

const ESPN_FEEDS = [
  {
    sportSlug: "football",
    leagueName: "English Premier League",
    country: "England",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard",
  },
  {
    sportSlug: "football",
    leagueName: "Spanish La Liga",
    country: "Spain",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard",
  },
  {
    sportSlug: "football",
    leagueName: "UEFA Champions League",
    country: "Europe",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard",
  },
  {
    sportSlug: "football",
    leagueName: "Italian Serie A",
    country: "Italy",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard",
  },
  {
    sportSlug: "football",
    leagueName: "German Bundesliga",
    country: "Germany",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard",
  },
  {
    sportSlug: "football",
    leagueName: "French Ligue 1",
    country: "France",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard",
  },
  {
    sportSlug: "football",
    leagueName: "UEFA Europa League",
    country: "Europe",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard",
  },
  {
    sportSlug: "basketball",
    leagueName: "NBA",
    country: "USA",
    url: "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard",
  },
  {
    sportSlug: "hockey",
    leagueName: "NHL",
    country: "North America",
    url: "https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard",
  },
  {
    sportSlug: "cricket",
    leagueName: "Big Bash League",
    country: "Australia",
    url: "https://site.api.espn.com/apis/site/v2/sports/cricket/8044/scoreboard",
  },
  {
    sportSlug: "cricket",
    leagueName: "Indian Premier League",
    country: "India",
    url: "https://site.api.espn.com/apis/site/v2/sports/cricket/8048/scoreboard",
  },
  {
    sportSlug: "tennis",
    leagueName: "ATP Tour",
    country: "International",
    url: "https://site.api.espn.com/apis/site/v2/sports/tennis/atp/scoreboard",
  },
  {
    sportSlug: "tennis",
    leagueName: "WTA Tour",
    country: "International",
    url: "https://site.api.espn.com/apis/site/v2/sports/tennis/wta/scoreboard",
  },
];

export function getSportsApiStatus() {
  const hasFootballData = Boolean(process.env.FOOTBALL_DATA_API_KEY?.trim());
  const hasCricketData = Boolean(process.env.CRICKET_DATA_API_KEY?.trim());
  const tsdbKey = process.env.THESPORTSDB_API_KEY?.trim() || "123";

  const providers = [
    "Public Multi-Sport Scoreboard Feed (Football, Basketball, Hockey, Cricket)",
    `TheSportsDB Free API (key: ${tsdbKey === "123" ? "public-free-123" : "custom"})`,
  ];
  if (hasFootballData) providers.push("Football-Data.org v4 (Configured)");
  if (hasCricketData) providers.push("CricketData.org / CricAPI (Configured)");

  return {
    configured: true,
    mode: DATA_SOURCES.OFFICIAL_API,
    providers,
    optionalKeys: {
      footballDataConfigured: hasFootballData,
      cricketDataConfigured: hasCricketData,
      theSportsDbKey: tsdbKey === "123" ? "default-free (123)" : "custom",
    },
    lastSyncAt: global.__rpLastSportsSyncAt || null,
    label: "Live Multi-Sport Free API Feed Active",
  };
}

function mapEspnStateToStatus(state, completed) {
  if (completed || state === "post") return MATCH_STATUS.COMPLETED;
  if (state === "in") return MATCH_STATUS.LIVE;
  return MATCH_STATUS.UPCOMING;
}

function normalizeColor(hex, fallback) {
  if (!hex) return fallback;
  const clean = String(hex).replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean}`;
  return fallback;
}

async function fetchEspnMultiSportFixtures() {
  const normalized = [];

  const results = await Promise.allSettled(
    ESPN_FEEDS.map(async (feed) => {
      const res = await fetch(feed.url, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const events = Array.isArray(json?.events) ? json.events.slice(0, 8) : [];
      const items = [];

      for (const ev of events) {
        const comp = ev?.competitions?.[0];
        const competitors = comp?.competitors || [];
        if (competitors.length < 2) continue;

        const home =
          competitors.find((c) => c.homeAway === "home") || competitors[0];
        const away =
          competitors.find((c) => c.homeAway === "away") || competitors[1];

        const teamAName = home?.team?.displayName || home?.team?.name;
        const teamBName = away?.team?.displayName || away?.team?.name;
        if (!teamAName || !teamBName) continue;

        const state = ev?.status?.type?.state || "pre";
        const completed = Boolean(ev?.status?.type?.completed);
        const status = mapEspnStateToStatus(state, completed);

        const statsObj = {};
        if (ev?.status?.type?.description) {
          statsObj.Status = ev.status.type.description;
        }
        if (comp?.venue?.address?.city) {
          statsObj.City = comp.venue.address.city;
        }
        if (home?.records?.[0]?.summary || away?.records?.[0]?.summary) {
          statsObj.Records = `${home?.records?.[0]?.summary || "-"} vs ${
            away?.records?.[0]?.summary || "-"
          }`;
        }

        items.push({
          externalId: `espn:${feed.sportSlug}:${ev.id}`,
          sportSlug: feed.sportSlug,
          leagueName: json?.leagues?.[0]?.name || feed.leagueName,
          country: feed.country,
          venue: comp?.venue?.fullName || `${feed.country} Stadium`,
          startTime: ev?.date ? new Date(ev.date) : new Date(),
          status,
          isFeatured: status === MATCH_STATUS.LIVE || feed.leagueName.includes("Premier") || feed.leagueName === "NBA",
          teamA: {
            name: teamAName,
            shortName: (home?.team?.abbreviation || teamAName.slice(0, 3)).toUpperCase().slice(0, 5),
            logoUrl: home?.team?.logo || "",
            primaryColor: normalizeColor(home?.team?.color, "#2775E8"),
          },
          teamB: {
            name: teamBName,
            shortName: (away?.team?.abbreviation || teamBName.slice(0, 3)).toUpperCase().slice(0, 5),
            logoUrl: away?.team?.logo || "",
            primaryColor: normalizeColor(away?.team?.color, "#18B978"),
          },
          score: {
            teamA: String(home?.score ?? "0"),
            teamB: String(away?.score ?? "0"),
            period: ev?.status?.type?.shortDetail || ev?.status?.type?.description || "",
            clock: ev?.status?.displayClock || "",
            detail: ev?.status?.type?.detail || "",
          },
          stats: statsObj,
        });
      }
      return items;
    })
  );

  for (const r of results) {
    if (r.status === "fulfilled" && Array.isArray(r.value)) {
      normalized.push(...r.value);
    }
  }
  return normalized;
}

async function fetchOptionalFootballDataOrg() {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY?.trim();
  if (!apiKey) return [];
  try {
    const res = await fetch("https://api.football-data.org/v4/matches", {
      headers: { "X-Auth-Token": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const matches = Array.isArray(data?.matches) ? data.matches.slice(0, 12) : [];
    return matches.map((m) => {
      const st =
        m.status === "IN_PLAY" || m.status === "PAUSED"
          ? MATCH_STATUS.LIVE
          : m.status === "FINISHED"
          ? MATCH_STATUS.COMPLETED
          : MATCH_STATUS.UPCOMING;
      return {
        externalId: `fdorg:${m.id}`,
        sportSlug: "football",
        leagueName: m.competition?.name || "Football-Data League",
        country: m.area?.name || "Europe",
        venue: m.venue || "Official Stadium",
        startTime: new Date(m.utcDate),
        status: st,
        isFeatured: st === MATCH_STATUS.LIVE,
        teamA: {
          name: m.homeTeam?.name || "Home",
          shortName: (m.homeTeam?.tla || "HOM").slice(0, 5),
          logoUrl: m.homeTeam?.crest || "",
          primaryColor: "#2775E8",
        },
        teamB: {
          name: m.awayTeam?.name || "Away",
          shortName: (m.awayTeam?.tla || "AWY").slice(0, 5),
          logoUrl: m.awayTeam?.crest || "",
          primaryColor: "#18B978",
        },
        score: {
          teamA: String(m.score?.fullTime?.home ?? 0),
          teamB: String(m.score?.fullTime?.away ?? 0),
          period: m.status,
          clock: "",
          detail: m.stage || "",
        },
        stats: { Competition: m.competition?.name || "Football" },
      };
    });
  } catch {
    return [];
  }
}

async function fetchOptionalCricketDataOrg() {
  const apiKey = process.env.CRICKET_DATA_API_KEY?.trim();
  if (!apiKey) return [];
  try {
    const res = await fetch(
      `https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(apiKey)}&offset=0`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data.slice(0, 10) : [];
    return list
      .filter((m) => Array.isArray(m.teams) && m.teams.length >= 2)
      .map((m) => {
        const st = m.matchEnded
          ? MATCH_STATUS.COMPLETED
          : m.matchStarted
          ? MATCH_STATUS.LIVE
          : MATCH_STATUS.UPCOMING;
        const scA = m.score?.[0] ? `${m.score[0].r}/${m.score[0].w} (${m.score[0].o})` : "0";
        const scB = m.score?.[1] ? `${m.score[1].r}/${m.score[1].w} (${m.score[1].o})` : "0";
        return {
          externalId: `cricapi:${m.id}`,
          sportSlug: "cricket",
          leagueName: m.series_id ? `Cricket ${m.matchType?.toUpperCase() || "Series"}` : "International Cricket",
          country: "International",
          venue: m.venue || "Cricket Ground",
          startTime: new Date(m.dateTimeGMT || m.date || Date.now()),
          status: st,
          isFeatured: st === MATCH_STATUS.LIVE,
          teamA: {
            name: m.teams[0],
            shortName: (m.teamInfo?.[0]?.shortname || m.teams[0].slice(0, 3)).toUpperCase(),
            logoUrl: m.teamInfo?.[0]?.img || "",
            primaryColor: "#2775E8",
          },
          teamB: {
            name: m.teams[1],
            shortName: (m.teamInfo?.[1]?.shortname || m.teams[1].slice(0, 3)).toUpperCase(),
            logoUrl: m.teamInfo?.[1]?.img || "",
            primaryColor: "#18B978",
          },
          score: {
            teamA: scA,
            teamB: scB,
            period: (m.matchType || "CRICKET").toUpperCase(),
            clock: "",
            detail: m.status || "",
          },
          stats: { Format: (m.matchType || "T20").toUpperCase() },
        };
      });
  } catch {
    return [];
  }
}

async function fetchOptionalTheSportsDbFallback() {
  const key = process.env.THESPORTSDB_API_KEY?.trim() || "123";
  try {
    const res = await fetch(
      `https://www.thesportsdb.com/api/v1/json/${encodeURIComponent(key)}/eventsnextleague.php?id=4328`,
      { cache: "no-store", signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return [];
    const text = await res.text();
    if (!text.startsWith("{")) return [];
    const json = JSON.parse(text);
    const evs = Array.isArray(json?.events) ? json.events.slice(0, 4) : [];
    return evs
      .filter((e) => e.strHomeTeam && e.strAwayTeam)
      .map((e) => ({
        externalId: `tsdb:${e.idEvent}`,
        sportSlug: "football",
        leagueName: e.strLeague || "English Premier League",
        country: e.strCountry || "England",
        venue: e.strVenue || "Stadium",
        startTime: new Date(e.strTimestamp || `${e.dateEvent}T${e.strTime || "15:00:00"}Z`),
        status:
          e.intHomeScore !== null && e.intHomeScore !== ""
            ? MATCH_STATUS.COMPLETED
            : MATCH_STATUS.UPCOMING,
        isFeatured: false,
        teamA: {
          name: e.strHomeTeam,
          shortName: e.strHomeTeam.slice(0, 3).toUpperCase(),
          logoUrl: e.strHomeTeamBadge || "",
          primaryColor: "#2775E8",
        },
        teamB: {
          name: e.strAwayTeam,
          shortName: e.strAwayTeam.slice(0, 3).toUpperCase(),
          logoUrl: e.strAwayTeamBadge || "",
          primaryColor: "#18B978",
        },
        score: {
          teamA: String(e.intHomeScore ?? "0"),
          teamB: String(e.intAwayScore ?? "0"),
          period: e.strStatus || "Scheduled",
          clock: "",
          detail: e.strVenue || "",
        },
        stats: { Source: "TheSportsDB" },
      }));
  } catch {
    return [];
  }
}

export async function syncLiveSportsToMongo({ force = false } = {}) {
  const nowMs = Date.now();
  const minCooldownMs = 4 * 60 * 1000; // 4 minutes throttle for background auto-sync
  if (!force && global.__rpLastSportsSyncMs && nowMs - global.__rpLastSportsSyncMs < minCooldownMs) {
    return {
      ok: true,
      skipped: true,
      message: "Sports feed synced recently.",
      lastSyncAt: global.__rpLastSportsSyncAt,
    };
  }

  global.__rpLastSportsSyncMs = nowMs;

  const [espnFixtures, fdFixtures, cricFixtures, tsdbFixtures] = await Promise.all([
    fetchEspnMultiSportFixtures(),
    fetchOptionalFootballDataOrg(),
    fetchOptionalCricketDataOrg(),
    fetchOptionalTheSportsDbFallback(),
  ]);

  const allFixtures = [...espnFixtures, ...fdFixtures, ...cricFixtures, ...tsdbFixtures];
  if (allFixtures.length === 0) {
    return {
      ok: false,
      created: 0,
      updated: 0,
      fetched: 0,
      message: "No external sports events could be fetched right now (offline or rate-limited).",
    };
  }

  const db = await getDb();
  await ensureIndexes(db);

  const sportsDocs = await db.collection(COLLECTIONS.SPORTS).find({}).toArray();
  const sportBySlug = new Map(sportsDocs.map((s) => [s.slug, s]));

  let created = 0;
  let updated = 0;
  const now = new Date();

  for (const fx of allFixtures) {
    const sport = sportBySlug.get(fx.sportSlug);
    if (!sport) continue;

    // Upsert League
    const leagueSlug = slugify(`${fx.sportSlug}-${fx.leagueName}`);
    await db.collection(COLLECTIONS.LEAGUES).updateOne(
      { slug: leagueSlug },
      {
        $setOnInsert: {
          sportId: sport._id,
          sportSlug: sport.slug,
          sportName: sport.name,
          name: fx.leagueName,
          slug: leagueSlug,
          country: fx.country || "International",
          season: String(now.getFullYear()),
          isActive: true,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true }
    );
    const leagueDoc = await db.collection(COLLECTIONS.LEAGUES).findOne({ slug: leagueSlug });

    // Upsert Team A & Team B (with real club logo URLs!)
    const upsertTeam = async (t) => {
      const tSlug = slugify(`${fx.sportSlug}-${t.name}`);
      await db.collection(COLLECTIONS.TEAMS).updateOne(
        { slug: tSlug },
        {
          $setOnInsert: {
            sportId: sport._id,
            sportSlug: sport.slug,
            sportName: sport.name,
            name: t.name,
            shortName: t.shortName,
            slug: tSlug,
            primaryColor: t.primaryColor,
            country: fx.country || "International",
            createdAt: now,
          },
          $set: {
            logoUrl: t.logoUrl || "",
            updatedAt: now,
          },
        },
        { upsert: true }
      );
      return db.collection(COLLECTIONS.TEAMS).findOne({ slug: tSlug });
    };

    const [teamADoc, teamBDoc] = await Promise.all([
      upsertTeam(fx.teamA),
      upsertTeam(fx.teamB),
    ]);

    const existingMatch = await db
      .collection(COLLECTIONS.MATCHES)
      .findOne({ externalId: fx.externalId });

    if (existingMatch) {
      // Update live score, telemetry, and status (do not overwrite if admin manually cancelled)
      const nextStatus =
        existingMatch.status === MATCH_STATUS.CANCELLED
          ? MATCH_STATUS.CANCELLED
          : fx.status;
      const marketsOpen =
        nextStatus === MATCH_STATUS.LIVE || nextStatus === MATCH_STATUS.UPCOMING;

      await db.collection(COLLECTIONS.MATCHES).updateOne(
        { _id: existingMatch._id },
        {
          $set: {
            status: nextStatus,
            marketsOpen,
            score: fx.score,
            stats: fx.stats,
            "teamA.logoUrl": fx.teamA.logoUrl || existingMatch.teamA?.logoUrl || "",
            "teamB.logoUrl": fx.teamB.logoUrl || existingMatch.teamB?.logoUrl || "",
            startTime: fx.startTime,
            lastUpdatedAt: now,
            updatedAt: now,
          },
        }
      );

      if (nextStatus === MATCH_STATUS.COMPLETED) {
        await db.collection(COLLECTIONS.PREDICTION_MARKETS).updateMany(
          { matchId: existingMatch._id, status: MARKET_STATUS.OPEN },
          { $set: { status: MARKET_STATUS.CLOSED, closedAt: now, updatedAt: now } }
        );
      }
      updated += 1;
    } else {
      const matchRes = await db.collection(COLLECTIONS.MATCHES).insertOne({
        externalId: fx.externalId,
        sportId: sport._id,
        sportSlug: sport.slug,
        sportName: sport.name,
        leagueId: leagueDoc._id,
        leagueName: leagueDoc.name,
        teamAId: teamADoc._id,
        teamBId: teamBDoc._id,
        teamA: {
          id: teamADoc._id.toString(),
          name: fx.teamA.name,
          shortName: fx.teamA.shortName,
          logoUrl: fx.teamA.logoUrl || "",
          primaryColor: fx.teamA.primaryColor,
        },
        teamB: {
          id: teamBDoc._id.toString(),
          name: fx.teamB.name,
          shortName: fx.teamB.shortName,
          logoUrl: fx.teamB.logoUrl || "",
          primaryColor: fx.teamB.primaryColor,
        },
        startTime: fx.startTime,
        status: fx.status,
        isFeatured: Boolean(fx.isFeatured),
        dataSource: DATA_SOURCES.OFFICIAL_API,
        venue: fx.venue,
        marketsOpen:
          fx.status === MATCH_STATUS.LIVE || fx.status === MATCH_STATUS.UPCOMING,
        score: fx.score,
        stats: fx.stats,
        lastUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      });

      const templates = buildDefaultMarketsForSport(
        sport.slug,
        fx.teamA.name,
        fx.teamB.name
      );
      const isClosed = fx.status === MATCH_STATUS.COMPLETED;

      for (let i = 0; i < templates.length; i++) {
        const tpl = templates[i];
        const mkRes = await db.collection(COLLECTIONS.PREDICTION_MARKETS).insertOne({
          matchId: matchRes.insertedId,
          sportSlug: sport.slug,
          marketType: tpl.marketType,
          title: tpl.title,
          status: isClosed ? MARKET_STATUS.CLOSED : MARKET_STATUS.OPEN,
          winningOptionId: null,
          sortOrder: i + 1,
          createdAt: now,
          updatedAt: now,
        });

        await db.collection(COLLECTIONS.MARKET_OPTIONS).insertMany(
          tpl.options.map((o, idx) => ({
            marketId: mkRes.insertedId,
            matchId: matchRes.insertedId,
            code: o.code,
            label: o.label,
            multiplier: o.multiplier,
            sortOrder: idx + 1,
            isWinner: false,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
      created += 1;
    }
  }

  global.__rpLastSportsSyncAt = now.toISOString();
  emitRealtimeEvent("sports:synced", {
    created,
    updated,
    fetched: allFixtures.length,
    syncedAt: global.__rpLastSportsSyncAt,
  });

  return {
    ok: true,
    created,
    updated,
    fetched: allFixtures.length,
    syncedAt: global.__rpLastSportsSyncAt,
    message: `Synced ${allFixtures.length} real fixtures from Live Sports APIs (${created} new matches added, ${updated} updated).`,
  };
}
