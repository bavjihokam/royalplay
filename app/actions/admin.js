"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/mongodb";
import {
  COLLECTIONS, ROLES, USER_STATUS, MATCH_STATUS, MARKET_STATUS, DATA_SOURCES, buildDefaultMarketsForSport, } from "@/models/collections";
import { assertActionAdmin } from "@/lib/auth";
import { canChangeUserRole } from "@/lib/permissions";
import { toObjectId } from "@/lib/db-utils";
import { slugify } from "@/lib/utils";
import {
  sanitizeText,
  sanitizeRichText,
  validateMultiplier,
  validateSafeUrl,
} from "@/lib/validation";
import { logAdminAction } from "@/lib/audit";
import { createNotification, createBulkNotifications } from "@/lib/notifications";
import { adminAdjustVirtualWallet } from "@/lib/wallet";
import {
  previewMarketSettlement,
  settleMarket,
  cancelMatchAndVoidAllMarkets,
} from "@/lib/settlement";
import { emitMatchEvent, emitRealtimeEvent } from "@/lib/realtime";

// ================= USER MANAGEMENT =================

export async function adminToggleUserStatusAction({ userId, status, reason }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const uid = toObjectId(userId);
  if (!uid) return { ok: false, error: "Invalid user ID." };
  if (String(uid) === String(auth.user.id)) {
    return { ok: false, error: "You cannot suspend your own administrator account." };
  }
  if (status !== USER_STATUS.ACTIVE && status !== USER_STATUS.SUSPENDED) {
    return { ok: false, error: "Invalid user status." };
  }
  const cleanReason = sanitizeText(reason, 300);
  if (cleanReason.length < 4) {
    return { ok: false, error: "Please provide a reason (at least 4 characters)." };
  }

  const db = await getDb();
  const target = await db.collection(COLLECTIONS.USERS).findOne({ _id: uid });
  if (!target) return { ok: false, error: "User not found." };
  if (target.role === ROLES.SUPER_ADMIN && auth.user.role !== ROLES.SUPER_ADMIN) {
    return { ok: false, error: "Only a Super Admin can modify another Super Admin." };
  }

  await db.collection(COLLECTIONS.USERS).updateOne(
    { _id: uid },
    { $set: { status, updatedAt: new Date() } }
  );

  await logAdminAction({
    adminUser: auth.user,
    action: status === USER_STATUS.SUSPENDED ? "user.suspend" : "user.reactivate",
    targetType: "user",
    targetId: uid.toString(),
    reason: cleanReason,
    before: { status: target.status },
    after: { status },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin/audit-logs");
  return { ok: true, message: `User ${target.username} is now ${status}.` };
}

export async function adminChangeUserRoleAction({ userId, role, reason }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;
  if (!canChangeUserRole(auth.user)) {
    return { ok: false, error: "Only Super Admins can change user roles." };
  }

  const uid = toObjectId(userId);
  if (!uid) return { ok: false, error: "Invalid user ID." };
  if (String(uid) === String(auth.user.id)) {
    return { ok: false, error: "Cannot change your own role." };
  }
  if (![ROLES.USER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(role)) {
    return { ok: false, error: "Invalid role." };
  }

  const cleanReason = sanitizeText(reason, 300);
  if (cleanReason.length < 4) {
    return { ok: false, error: "Reason required for role change." };
  }

  const db = await getDb();
  const target = await db.collection(COLLECTIONS.USERS).findOne({ _id: uid });
  if (!target) return { ok: false, error: "User not found." };

  await db
    .collection(COLLECTIONS.USERS)
    .updateOne({ _id: uid }, { $set: { role, updatedAt: new Date() } });

  await logAdminAction({
    adminUser: auth.user,
    action: "user.change_role",
    targetType: "user",
    targetId: uid.toString(),
    reason: cleanReason,
    before: { role: target.role },
    after: { role },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin/audit-logs");
  return { ok: true, message: `Updated ${target.username} role to ${role}.` };
}

// ================= SPORTS, LEAGUES & TEAMS =================

export async function adminCreateSportAction({ name, icon = "trophy", sortOrder = 10, licensedOnly = false }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const cleanName = sanitizeText(name, 60);
  if (cleanName.length < 2) return { ok: false, error: "Sport name is required." };
  const slug = slugify(cleanName);

  const db = await getDb();
  const existing = await db.collection(COLLECTIONS.SPORTS).findOne({ slug });
  if (existing) return { ok: false, error: "A sport with this slug already exists." };

  const now = new Date();
  const doc = {
    name: cleanName,
    slug,
    icon: sanitizeText(icon, 40) || "trophy",
    sortOrder: Number(sortOrder) || 10,
    isActive: true,
    licensedOnly: Boolean(licensedOnly),
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection(COLLECTIONS.SPORTS).insertOne(doc);
  await logAdminAction({
    adminUser: auth.user,
    action: "sport.create",
    targetType: "sport",
    targetId: res.insertedId.toString(),
    after: { name: cleanName, slug },
  });

  revalidatePath("/admin/sports");
  revalidatePath("/sports");
  revalidatePath("/");
  return { ok: true, message: `Created sport ${cleanName}.` };
}

export async function adminToggleSportAction({ sportId, isActive }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const sid = toObjectId(sportId);
  if (!sid) return { ok: false, error: "Invalid sport ID." };

  const db = await getDb();
  await db
    .collection(COLLECTIONS.SPORTS)
    .updateOne({ _id: sid }, { $set: { isActive: Boolean(isActive), updatedAt: new Date() } });

  await logAdminAction({
    adminUser: auth.user,
    action: "sport.toggle",
    targetType: "sport",
    targetId: sid.toString(),
    after: { isActive: Boolean(isActive) },
  });

  revalidatePath("/admin/sports");
  revalidatePath("/sports");
  revalidatePath("/");
  return { ok: true };
}

export async function adminCreateLeagueAction({ sportId, name, country = "International", season = "2026" }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const sid = toObjectId(sportId);
  const cleanName = sanitizeText(name, 80);
  if (!sid || cleanName.length < 2) {
    return { ok: false, error: "Sport and league name are required." };
  }

  const db = await getDb();
  const sport = await db.collection(COLLECTIONS.SPORTS).findOne({ _id: sid });
  if (!sport) return { ok: false, error: "Selected sport not found." };

  const slug = slugify(`${sport.slug}-${cleanName}`);
  const existing = await db.collection(COLLECTIONS.LEAGUES).findOne({ slug });
  if (existing) return { ok: false, error: "League already exists for this sport." };

  const now = new Date();
  const res = await db.collection(COLLECTIONS.LEAGUES).insertOne({
    sportId: sid,
    sportSlug: sport.slug,
    sportName: sport.name,
    name: cleanName,
    slug,
    country: sanitizeText(country, 60) || "International",
    season: sanitizeText(season, 30) || "2026",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });

  await logAdminAction({
    adminUser: auth.user,
    action: "league.create",
    targetType: "league",
    targetId: res.insertedId.toString(),
    after: { name: cleanName, sport: sport.name },
  });

  revalidatePath("/admin/sports");
  revalidatePath("/admin/matches/create");
  return { ok: true, message: `Created league ${cleanName}.` };
}

export async function adminCreateTeamAction({
  sportId,
  name,
  shortName,
  logoUrl = "",
  primaryColor = "#2775E8",
  country = "International",
}) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const sid = toObjectId(sportId);
  const cleanName = sanitizeText(name, 80);
  const cleanShort = sanitizeText(shortName || cleanName.slice(0, 3), 8).toUpperCase();
  if (!sid || cleanName.length < 2) {
    return { ok: false, error: "Sport and team name are required." };
  }

  const safeLogo = logoUrl ? validateSafeUrl(logoUrl) : "";
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(primaryColor) ? primaryColor : "#2775E8";

  const db = await getDb();
  const sport = await db.collection(COLLECTIONS.SPORTS).findOne({ _id: sid });
  if (!sport) return { ok: false, error: "Sport not found." };

  const slug = slugify(`${sport.slug}-${cleanName}`);
  const existing = await db.collection(COLLECTIONS.TEAMS).findOne({ slug });
  if (existing) return { ok: false, error: "Team already exists for this sport." };

  const now = new Date();
  const res = await db.collection(COLLECTIONS.TEAMS).insertOne({
    sportId: sid,
    sportSlug: sport.slug,
    sportName: sport.name,
    name: cleanName,
    shortName: cleanShort,
    slug,
    logoUrl: safeLogo,
    primaryColor: safeColor,
    country: sanitizeText(country, 60) || "International",
    createdAt: now,
    updatedAt: now,
  });

  await logAdminAction({
    adminUser: auth.user,
    action: "team.create",
    targetType: "team",
    targetId: res.insertedId.toString(),
    after: { name: cleanName, shortName: cleanShort, sport: sport.name },
  });

  revalidatePath("/admin/sports");
  revalidatePath("/admin/matches/create");
  return { ok: true, message: `Created team ${cleanName}.` };
}

// ================= MATCH MANAGEMENT =================

export async function adminCreateMatchAction({
  sportId,
  leagueId,
  teamAId,
  teamBId,
  startTime,
  status = MATCH_STATUS.UPCOMING,
  isFeatured = false,
  dataSource = DATA_SOURCES.ADMIN_MANAGED,
  venue = "",
  generateDefaultMarkets = true,
  announceMatch = false,
}) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const sid = toObjectId(sportId);
  const lid = toObjectId(leagueId);
  const taId = toObjectId(teamAId);
  const tbId = toObjectId(teamBId);

  if (!sid || !lid || !taId || !tbId) {
    return { ok: false, error: "Sport, league, Team A, and Team B are required." };
  }
  if (String(taId) === String(tbId)) {
    return { ok: false, error: "Team A and Team B must be different teams." };
  }

  const parsedStart = new Date(startTime);
  if (Number.isNaN(parsedStart.getTime())) {
    return { ok: false, error: "Valid match date and time are required." };
  }

  const allowedStatuses = Object.values(MATCH_STATUS);
  const cleanStatus = allowedStatuses.includes(status) ? status : MATCH_STATUS.UPCOMING;
  const cleanSource = Object.values(DATA_SOURCES).includes(dataSource)
    ? dataSource
    : DATA_SOURCES.ADMIN_MANAGED;

  const db = await getDb();
  const [sport, league, teamA, teamB] = await Promise.all([
    db.collection(COLLECTIONS.SPORTS).findOne({ _id: sid }),
    db.collection(COLLECTIONS.LEAGUES).findOne({ _id: lid }),
    db.collection(COLLECTIONS.TEAMS).findOne({ _id: taId }),
    db.collection(COLLECTIONS.TEAMS).findOne({ _id: tbId }),
  ]);

  if (!sport || !league || !teamA || !teamB) {
    return { ok: false, error: "One or more selected entities (sport, league, teams) were not found." };
  }

  const now = new Date();
  const matchDoc = {
    sportId: sid,
    sportSlug: sport.slug,
    sportName: sport.name,
    leagueId: lid,
    leagueName: league.name,
    teamAId: taId,
    teamBId: tbId,
    teamA: {
      id: taId.toString(),
      name: teamA.name,
      shortName: teamA.shortName,
      logoUrl: teamA.logoUrl || "",
      primaryColor: teamA.primaryColor || "#2775E8",
    },
    teamB: {
      id: tbId.toString(),
      name: teamB.name,
      shortName: teamB.shortName,
      logoUrl: teamB.logoUrl || "",
      primaryColor: teamB.primaryColor || "#18B978",
    },
    startTime: parsedStart,
    status: cleanStatus,
    isFeatured: Boolean(isFeatured),
    dataSource: cleanSource,
    venue: sanitizeText(venue, 120) || `${league.country} Arena`,
    marketsOpen: cleanStatus === MATCH_STATUS.UPCOMING || cleanStatus === MATCH_STATUS.LIVE,
    score: {
      teamA: "0",
      teamB: "0",
      period: cleanStatus === MATCH_STATUS.LIVE ? "In Play" : "Scheduled",
      clock: "",
      detail: "",
    },
    stats: {},
    lastUpdatedAt: now,
    createdBy: toObjectId(auth.user.id),
    createdAt: now,
    updatedAt: now,
  };

  const matchRes = await db.collection(COLLECTIONS.MATCHES).insertOne(matchDoc);
  const matchId = matchRes.insertedId;

  let createdMarkets = 0;
  if (generateDefaultMarkets) {
    const templates = buildDefaultMarketsForSport(sport.slug, teamA.name, teamB.name);
    for (let i = 0; i < templates.length; i++) {
      const tpl = templates[i];
      const mkRes = await db.collection(COLLECTIONS.PREDICTION_MARKETS).insertOne({
        matchId,
        sportSlug: sport.slug,
        marketType: tpl.marketType,
        title: tpl.title,
        status: MARKET_STATUS.OPEN,
        winningOptionId: null,
        sortOrder: i + 1,
        createdAt: now,
        updatedAt: now,
      });
      const optionDocs = tpl.options.map((opt, idx) => ({
        marketId: mkRes.insertedId,
        matchId,
        code: opt.code,
        label: opt.label,
        multiplier: opt.multiplier,
        sortOrder: idx + 1,
        isWinner: false,
        createdAt: now,
        updatedAt: now,
      }));
      await db.collection(COLLECTIONS.MARKET_OPTIONS).insertMany(optionDocs);
      createdMarkets += 1;
    }
  }

  if (announceMatch) {
    await db.collection(COLLECTIONS.ANNOUNCEMENTS).insertOne({
      title: `New ${sport.name} Match: ${teamA.name} vs ${teamB.name}`,
      content: `${league.name} virtual prediction markets are now open for ${teamA.name} vs ${teamB.name}.`,
      category: "match",
      priority: 2,
      isActive: true,
      createdBy: toObjectId(auth.user.id),
      expiresAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  await logAdminAction({
    adminUser: auth.user,
    action: "match.create",
    targetType: "match",
    targetId: matchId.toString(),
    after: {
      title: `${teamA.name} vs ${teamB.name}`,
      sport: sport.name,
      status: cleanStatus,
      marketsCreated: createdMarkets,
    },
  });

  emitRealtimeEvent("match:created", {
    matchId: matchId.toString(),
    sportSlug: sport.slug,
    status: cleanStatus,
  });

  revalidatePath("/");
  revalidatePath("/sports");
  revalidatePath(`/sports/${sport.slug}`);
  revalidatePath("/upcoming");
  revalidatePath("/live");
  revalidatePath("/admin/matches");
  return {
    ok: true,
    matchId: matchId.toString(),
    message: `Match created with ${createdMarkets} virtual prediction markets.`,
  };
}

export async function adminUpdateMatchScoreAction({
  matchId,
  teamAScore,
  teamBScore,
  period,
  clock,
  detail,
  stats,
  marketsOpen,
  isFeatured,
  venue,
  dataSource,
}) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const mid = toObjectId(matchId);
  if (!mid) return { ok: false, error: "Invalid match ID." };

  const db = await getDb();
  const match = await db.collection(COLLECTIONS.MATCHES).findOne({ _id: mid });
  if (!match) return { ok: false, error: "Match not found." };

  const cleanStats = {};
  if (stats && typeof stats === "object") {
    for (const [k, v] of Object.entries(stats)) {
      const ck = sanitizeText(k, 40);
      const cv = sanitizeText(String(v ?? ""), 80);
      if (ck && cv !== "") cleanStats[ck] = cv;
    }
  }

  const now = new Date();
  const updateFields = {
    score: {
      teamA: sanitizeText(String(teamAScore ?? match.score?.teamA ?? "0"), 32),
      teamB: sanitizeText(String(teamBScore ?? match.score?.teamB ?? "0"), 32),
      period: sanitizeText(String(period ?? match.score?.period ?? ""), 40),
      clock: sanitizeText(String(clock ?? match.score?.clock ?? ""), 32),
      detail: sanitizeText(String(detail ?? match.score?.detail ?? ""), 140),
    },
    stats: Object.keys(cleanStats).length > 0 ? cleanStats : match.stats || {},
    lastUpdatedAt: now,
    updatedAt: now,
  };

  if (typeof marketsOpen === "boolean") updateFields.marketsOpen = marketsOpen;
  if (typeof isFeatured === "boolean") updateFields.isFeatured = isFeatured;
  if (typeof venue === "string" && venue.trim()) {
    updateFields.venue = sanitizeText(venue, 120);
  }
  if (dataSource && Object.values(DATA_SOURCES).includes(dataSource)) {
    updateFields.dataSource = dataSource;
  }

  await db
    .collection(COLLECTIONS.MATCHES)
    .updateOne({ _id: mid }, { $set: updateFields });

  await logAdminAction({
    adminUser: auth.user,
    action: "match.update_score",
    targetType: "match",
    targetId: mid.toString(),
    before: { score: match.score, marketsOpen: match.marketsOpen },
    after: { score: updateFields.score, marketsOpen: updateFields.marketsOpen ?? match.marketsOpen },
  });

  emitMatchEvent(mid.toString(), "match:updated", {
    matchId: mid.toString(),
    score: updateFields.score,
    stats: updateFields.stats,
    marketsOpen: updateFields.marketsOpen ?? match.marketsOpen,
    lastUpdatedAt: now.toISOString(),
  });

  revalidatePath("/");
  revalidatePath("/live");
  revalidatePath(`/match/${mid.toString()}`);
  revalidatePath(`/admin/matches/${mid.toString()}`);
  return { ok: true, message: "Match score and live telemetry updated." };
}

export async function adminTransitionMatchStatusAction({ matchId, status, reason = "" }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const mid = toObjectId(matchId);
  if (!mid) return { ok: false, error: "Invalid match ID." };
  if (!Object.values(MATCH_STATUS).includes(status)) {
    return { ok: false, error: "Invalid target match status." };
  }

  if (status === MATCH_STATUS.CANCELLED) {
    const res = await cancelMatchAndVoidAllMarkets({
      matchId: mid.toString(),
      adminUser: auth.user,
      reason: reason || "Match cancelled via admin match console",
    });
    revalidatePath("/");
    revalidatePath("/live");
    revalidatePath("/upcoming");
    revalidatePath("/results");
    revalidatePath(`/match/${mid.toString()}`);
    revalidatePath(`/admin/matches/${mid.toString()}`);
    revalidatePath("/admin/results");
    return res.ok
      ? { ok: true, message: `Match cancelled and ${res.voidedMarkets} markets voided & refunded.` }
      : res;
  }

  const db = await getDb();
  const match = await db.collection(COLLECTIONS.MATCHES).findOne({ _id: mid });
  if (!match) return { ok: false, error: "Match not found." };

  const now = new Date();
  const marketsOpen = status === MATCH_STATUS.LIVE || status === MATCH_STATUS.UPCOMING;

  await db.collection(COLLECTIONS.MATCHES).updateOne(
    { _id: mid },
    {
      $set: {
        status,
        marketsOpen,
        lastUpdatedAt: now,
        updatedAt: now,
      },
    }
  );

  if (status === MATCH_STATUS.COMPLETED || status === MATCH_STATUS.PAUSED) {
    await db.collection(COLLECTIONS.PREDICTION_MARKETS).updateMany(
      { matchId: mid, status: MARKET_STATUS.OPEN },
      { $set: { status: MARKET_STATUS.CLOSED, closedAt: now, updatedAt: now } }
    );
  }

  // Notify users with predictions on this match when match starts or completes
  if (status === MATCH_STATUS.LIVE || status === MATCH_STATUS.COMPLETED) {
    const predictorIds = await db
      .collection(COLLECTIONS.PREDICTIONS)
      .distinct("userId", { matchId: mid });
    if (predictorIds.length > 0) {
      await createBulkNotifications(predictorIds, {
        type: status === MATCH_STATUS.LIVE ? "match_starting" : "match_completed",
        title:
          status === MATCH_STATUS.LIVE
            ? `Match Live: ${match.teamA.name} vs ${match.teamB.name}`
            : `Match Completed: ${match.teamA.name} vs ${match.teamB.name}`,
        message:
          status === MATCH_STATUS.LIVE
            ? `${match.teamA.name} vs ${match.teamB.name} is now LIVE! Track live scores on RoyalPlay.`
            : `${match.teamA.name} vs ${match.teamB.name} finished (${match.score?.teamA || 0} - ${match.score?.teamB || 0}). Results will settle shortly.`,
        link: `/match/${mid.toString()}`,
      });
    }
  }

  await logAdminAction({
    adminUser: auth.user,
    action: `match.status_${status}`,
    targetType: "match",
    targetId: mid.toString(),
    reason: sanitizeText(reason || `Status changed to ${status}`, 300),
    before: { status: match.status },
    after: { status, marketsOpen },
  });

  emitMatchEvent(mid.toString(), "match:updated", {
    matchId: mid.toString(),
    status,
    marketsOpen,
    lastUpdatedAt: now.toISOString(),
  });

  revalidatePath("/");
  revalidatePath("/live");
  revalidatePath("/upcoming");
  revalidatePath("/results");
  revalidatePath(`/match/${mid.toString()}`);
  revalidatePath(`/admin/matches/${mid.toString()}`);
  revalidatePath("/admin/matches");
  revalidatePath("/admin/results");
  return { ok: true, message: `Match status updated to ${status.toUpperCase()}.` };
}

// ================= MARKETS =================

export async function adminCreateMarketAction({ matchId, title, marketType = "custom", options = [] }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const mid = toObjectId(matchId);
  const cleanTitle = sanitizeText(title, 100);
  if (!mid || cleanTitle.length < 3) {
    return { ok: false, error: "Match and market title are required." };
  }
  if (!Array.isArray(options) || options.length < 2) {
    return { ok: false, error: "At least 2 prediction options are required." };
  }

  const parsedOptions = [];
  for (let i = 0; i < options.length; i++) {
    const label = sanitizeText(options[i]?.label, 80);
    const multRes = validateMultiplier(options[i]?.multiplier);
    if (!label || !multRes.ok) {
      return { ok: false, error: `Option #${i + 1} needs a valid label and multiplier (1.05-50).` };
    }
    parsedOptions.push({
      label,
      code: slugify(label).toUpperCase().replace(/-/g, "_").slice(0, 24) || `OPT_${i + 1}`,
      multiplier: multRes.value,
      sortOrder: i + 1,
    });
  }

  const db = await getDb();
  const match = await db.collection(COLLECTIONS.MATCHES).findOne({ _id: mid });
  if (!match) return { ok: false, error: "Match not found." };

  const existingCount = await db
    .collection(COLLECTIONS.PREDICTION_MARKETS)
    .countDocuments({ matchId: mid });
  const now = new Date();
  const mkRes = await db.collection(COLLECTIONS.PREDICTION_MARKETS).insertOne({
    matchId: mid,
    sportSlug: match.sportSlug,
    marketType: sanitizeText(marketType, 40) || "custom",
    title: cleanTitle,
    status: MARKET_STATUS.OPEN,
    winningOptionId: null,
    sortOrder: existingCount + 1,
    createdAt: now,
    updatedAt: now,
  });

  await db.collection(COLLECTIONS.MARKET_OPTIONS).insertMany(
    parsedOptions.map((o) => ({
      ...o,
      marketId: mkRes.insertedId,
      matchId: mid,
      isWinner: false,
      createdAt: now,
      updatedAt: now,
    }))
  );

  await logAdminAction({
    adminUser: auth.user,
    action: "market.create",
    targetType: "prediction_market",
    targetId: mkRes.insertedId.toString(),
    after: { matchId: mid.toString(), title: cleanTitle, optionCount: parsedOptions.length },
  });

  emitMatchEvent(mid.toString(), "market:updated", { matchId: mid.toString() });
  revalidatePath(`/match/${mid.toString()}`);
  revalidatePath(`/admin/matches/${mid.toString()}`);
  revalidatePath("/admin/markets");
  return { ok: true, message: `Market "${cleanTitle}" created.` };
}

export async function adminToggleMarketStatusAction({ marketId, status }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const mkid = toObjectId(marketId);
  if (!mkid) return { ok: false, error: "Invalid market ID." };
  if (status !== MARKET_STATUS.OPEN && status !== MARKET_STATUS.CLOSED) {
    return { ok: false, error: "Markets can only be toggled between open and closed." };
  }

  const db = await getDb();
  const market = await db
    .collection(COLLECTIONS.PREDICTION_MARKETS)
    .findOne({ _id: mkid });
  if (!market) return { ok: false, error: "Market not found." };
  if (market.status === MARKET_STATUS.SETTLED || market.status === MARKET_STATUS.VOIDED) {
    return { ok: false, error: "Settled or voided markets cannot be reopened." };
  }

  const now = new Date();
  await db.collection(COLLECTIONS.PREDICTION_MARKETS).updateOne(
    { _id: mkid },
    {
      $set: {
        status,
        closedAt: status === MARKET_STATUS.CLOSED ? now : null,
        updatedAt: now,
      },
    }
  );

  await logAdminAction({
    adminUser: auth.user,
    action: "market.toggle_status",
    targetType: "prediction_market",
    targetId: mkid.toString(),
    before: { status: market.status },
    after: { status },
  });

  emitMatchEvent(market.matchId.toString(), "market:updated", {
    matchId: market.matchId.toString(),
    marketId: mkid.toString(),
    status,
  });

  revalidatePath(`/match/${market.matchId.toString()}`);
  revalidatePath(`/admin/matches/${market.matchId.toString()}`);
  revalidatePath("/admin/markets");
  return { ok: true, message: `Market is now ${status}.` };
}

export async function adminUpdateOptionMultiplierAction({ optionId, multiplier }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const oid = toObjectId(optionId);
  const multRes = validateMultiplier(multiplier);
  if (!oid || !multRes.ok) {
    return { ok: false, error: multRes.error || "Invalid option." };
  }

  const db = await getDb();
  const opt = await db.collection(COLLECTIONS.MARKET_OPTIONS).findOne({ _id: oid });
  if (!opt) return { ok: false, error: "Option not found." };

  await db
    .collection(COLLECTIONS.MARKET_OPTIONS)
    .updateOne({ _id: oid }, { $set: { multiplier: multRes.value, updatedAt: new Date() } });

  await logAdminAction({
    adminUser: auth.user,
    action: "market.update_multiplier",
    targetType: "market_option",
    targetId: oid.toString(),
    before: { multiplier: opt.multiplier },
    after: { multiplier: multRes.value },
  });

  emitMatchEvent(opt.matchId.toString(), "market:updated", {
    matchId: opt.matchId.toString(),
  });

  revalidatePath(`/match/${opt.matchId.toString()}`);
  revalidatePath("/admin/markets");
  return { ok: true, message: `Updated multiplier to ${multRes.value}x.` };
}

// ================= SETTLEMENT =================

export async function adminPreviewSettlementAction({ marketId, winningOptionId, action = "settle" }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;
  return previewMarketSettlement({ marketId, winningOptionId, action });
}

export async function adminConfirmSettlementAction({ marketId, winningOptionId, action = "settle", reason = "" }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const res = await settleMarket({
    marketId,
    winningOptionId,
    action,
    adminUser: auth.user,
    reason,
  });

  if (res.ok) {
    revalidatePath("/admin/results");
    revalidatePath("/admin/predictions");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/transactions");
    revalidatePath("/admin/audit-logs");
    revalidatePath("/results");
    revalidatePath("/leaderboard");
    revalidatePath("/my-predictions");
  }

  return res;
}

// ================= VIRTUAL COINS =================

export async function adminAdjustWalletAction({ userId, amount, reason }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const res = await adminAdjustVirtualWallet({
    adminUser: auth.user,
    targetUserId: userId,
    amount,
    reason,
  });

  if (res.ok) {
    revalidatePath("/admin/virtual-coins");
    revalidatePath("/admin/transactions");
    revalidatePath("/admin/users");
    revalidatePath("/admin/audit-logs");
  }
  return res;
}

// ================= ANNOUNCEMENTS & NOTIFICATIONS =================

export async function adminCreateAnnouncementAction({
  title,
  content,
  category = "general",
  priority = 1,
  broadcastNotification = true,
}) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const cleanTitle = sanitizeText(title, 120);
  const cleanContent = sanitizeRichText(content, 800);
  if (cleanTitle.length < 3 || cleanContent.length < 5) {
    return { ok: false, error: "Title and message content are required." };
  }

  const db = await getDb();
  const now = new Date();
  const doc = {
    title: cleanTitle,
    content: cleanContent,
    category: sanitizeText(category, 40) || "general",
    priority: Number(priority) || 1,
    isActive: true,
    createdBy: toObjectId(auth.user.id),
    createdByUsername: auth.user.username,
    expiresAt: null,
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection(COLLECTIONS.ANNOUNCEMENTS).insertOne(doc);

  let notifiedCount = 0;
  if (broadcastNotification) {
    const activeUsers = await db
      .collection(COLLECTIONS.USERS)
      .find({ status: USER_STATUS.ACTIVE }, { projection: { _id: 1 } })
      .toArray();
    notifiedCount = await createBulkNotifications(
      activeUsers.map((u) => u._id),
      {
        type: "announcement",
        title: cleanTitle,
        message: cleanContent,
        link: "/notifications",
      }
    );
  }

  await logAdminAction({
    adminUser: auth.user,
    action: "announcement.create",
    targetType: "announcement",
    targetId: res.insertedId.toString(),
    after: { title: cleanTitle, notifiedCount },
  });

  emitRealtimeEvent("announcement:created", { title: cleanTitle });
  revalidatePath("/");
  revalidatePath("/admin/notifications");
  return {
    ok: true,
    message: `Announcement published${notifiedCount ? ` and sent to ${notifiedCount} users` : ""}.`,
  };
}

export async function adminToggleAnnouncementAction({ announcementId, isActive }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const aid = toObjectId(announcementId);
  if (!aid) return { ok: false, error: "Invalid announcement ID." };

  const db = await getDb();
  await db
    .collection(COLLECTIONS.ANNOUNCEMENTS)
    .updateOne({ _id: aid }, { $set: { isActive: Boolean(isActive), updatedAt: new Date() } });

  await logAdminAction({
    adminUser: auth.user,
    action: "announcement.toggle",
    targetType: "announcement",
    targetId: aid.toString(),
    after: { isActive: Boolean(isActive) },
  });

  revalidatePath("/");
  revalidatePath("/admin/notifications");
  return { ok: true };
}

export async function adminSendUserNotificationAction({ userId, title, message, link = "/notifications" }) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const uid = toObjectId(userId);
  const cleanTitle = sanitizeText(title, 120);
  const cleanMessage = sanitizeText(message, 400);
  if (!uid || !cleanTitle || !cleanMessage) {
    return { ok: false, error: "User, title, and message are required." };
  }

  await createNotification({
    userId: uid,
    type: "admin_message",
    title: cleanTitle,
    message: cleanMessage,
    link: sanitizeText(link, 160) || "/notifications",
  });

  await logAdminAction({
    adminUser: auth.user,
    action: "notification.send_direct",
    targetType: "user",
    targetId: uid.toString(),
    after: { title: cleanTitle },
  });

  revalidatePath("/admin/notifications");
  return { ok: true, message: "Notification delivered to user." };
}

// ================= APPLICATION SETTINGS =================

export async function adminUpdateSettingsAction({
  welcomeBonus,
  minPredictionPoints,
  maxPredictionPoints,
  minDeposit,
  maxDeposit,
  minWithdrawal,
  maxWithdrawal,
  upiId,
  upiMerchantName,
  upiInstructions,
  autoSyncSportsApi,
  allowRegistrations,
  maintenanceMode,
  showDemoBanner,
  leaderboardEnabled,
  disclaimerText,
}) {
  const auth = await assertActionAdmin();
  if (!auth.ok) return auth;

  const wb = Number(welcomeBonus);
  const minP = Number(minPredictionPoints);
  const maxP = Number(maxPredictionPoints);
  const minDep = Number(minDeposit ?? 100);
  const maxDep = Number(maxDeposit ?? 100000);
  const minWd = Number(minWithdrawal ?? 200);
  const maxWd = Number(maxWithdrawal ?? 50000);

  if (!Number.isFinite(wb) || wb < 0 || wb > 100000) {
    return { ok: false, error: "Welcome bonus must be between ₹0 and ₹100,000." };
  }
  if (!Number.isFinite(minP) || minP < 1 || !Number.isFinite(maxP) || maxP < minP) {
    return { ok: false, error: "Prediction limits must satisfy ₹1 <= min <= max." };
  }
  if (!Number.isFinite(minDep) || minDep < 10 || !Number.isFinite(maxDep) || maxDep < minDep) {
    return { ok: false, error: "Deposit limits must satisfy ₹10 <= min <= max." };
  }
  if (!Number.isFinite(minWd) || minWd < 10 || !Number.isFinite(maxWd) || maxWd < minWd) {
    return { ok: false, error: "Withdrawal limits must satisfy ₹10 <= min <= max." };
  }

  const cleanUpi = sanitizeText(upiId || "royalplay@upi", 90).toLowerCase();
  if (!/^[a-z0-9._-]{2,64}@[a-z0-9.-]{2,32}$/.test(cleanUpi)) {
    return { ok: false, error: "Enter a valid Admin UPI ID (e.g. royalplay@okaxis)." };
  }

  const db = await getDb();
  const prev = await db
    .collection(COLLECTIONS.APPLICATION_SETTINGS)
    .findOne({ key: "global" });

  const update = {
    welcomeBonus: Math.round(wb),
    minPredictionPoints: Math.round(minP),
    maxPredictionPoints: Math.round(maxP),
    minDeposit: Math.round(minDep),
    maxDeposit: Math.round(maxDep),
    minWithdrawal: Math.round(minWd),
    maxWithdrawal: Math.round(maxWd),
    upiId: cleanUpi,
    upiMerchantName: sanitizeText(upiMerchantName || "RoyalPlay Sports", 80),
    upiInstructions: sanitizeText(upiInstructions || "", 400),
    autoSyncSportsApi: Boolean(autoSyncSportsApi),
    allowRegistrations: Boolean(allowRegistrations),
    maintenanceMode: Boolean(maintenanceMode),
    showDemoBanner: Boolean(showDemoBanner),
    leaderboardEnabled: Boolean(leaderboardEnabled),
    disclaimerText: sanitizeText(disclaimerText, 400),
    updatedBy: toObjectId(auth.user.id),
    updatedAt: new Date(),
  };

  await db
    .collection(COLLECTIONS.APPLICATION_SETTINGS)
    .updateOne({ key: "global" }, { $set: update }, { upsert: true });

  await logAdminAction({
    adminUser: auth.user,
    action: "settings.update",
    targetType: "application_settings",
    targetId: "global",
    before: prev
      ? {
          upiId: prev.upiId,
          welcomeBonus: prev.welcomeBonus,
          minDeposit: prev.minDeposit,
          minWithdrawal: prev.minWithdrawal,
          maintenanceMode: prev.maintenanceMode,
        }
      : null,
    after: update,
  });

  revalidatePath("/");
  revalidatePath("/deposit");
  revalidatePath("/withdraw");
  revalidatePath("/wallet");
  revalidatePath("/admin/settings");
  return { ok: true, message: "Platform & UPI settings saved." };
}
