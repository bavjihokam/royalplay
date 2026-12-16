import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS, ROLES, USER_STATUS, ensureIndexes } from "@/models/collections";
import { serializeDoc, toObjectId } from "@/lib/db-utils";
import { isAdminRole, isSuperAdminRole } from "@/lib/permissions";

export const SESSION_COOKIE_NAME = "rp_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set and at least 32 characters long.");
  }
  return secret;
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input) {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(b64, "base64").toString("utf8");
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  if (!password || !hash) return false;
  return bcrypt.compare(password, hash);
}

export function signSessionToken(payload) {
  const secret = getAuthSecret();
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    uid: String(payload.uid),
    role: String(payload.role || ROLES.USER),
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const secret = getAuthSecret();
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(encoded)
      .digest("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const payload = JSON.parse(base64UrlDecode(encoded));
    if (!payload?.uid || !payload?.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(user) {
  const token = signSessionToken({
    uid: user.id || user._id,
    role: user.role,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = verifySessionToken(token);
    if (!payload) return null;

    const uid = toObjectId(payload.uid);
    if (!uid) return null;

    const db = await getDb();
    await ensureIndexes(db);
    const userDoc = await db.collection(COLLECTIONS.USERS).findOne(
      { _id: uid },
      {
        projection: {
          passwordHash: 0,
          resetTokenHash: 0,
          resetTokenExpiresAt: 0,
        },
      }
    );

    if (!userDoc || userDoc.status !== USER_STATUS.ACTIVE) {
      return null;
    }

    const walletDoc = await db
      .collection(COLLECTIONS.VIRTUAL_WALLETS)
      .findOne({ userId: uid });

    const unreadNotifications = await db
      .collection(COLLECTIONS.NOTIFICATIONS)
      .countDocuments({ userId: uid, isRead: false });

    const serialized = serializeDoc(userDoc);
    return {
      ...serialized,
      walletBalance: walletDoc ? Number(walletDoc.balance || 0) : 0,
      unreadNotifications,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(redirectTo = "/login") {
  const user = await getCurrentUser();
  if (!user) {
    redirect(redirectTo);
  }
  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin/dashboard");
  }
  if (!isAdminRole(user.role)) {
    redirect("/?error=unauthorized");
  }
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireAdmin();
  if (!isSuperAdminRole(user.role)) {
    redirect("/admin/dashboard?error=super_admin_required");
  }
  return user;
}

export async function assertActionAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please log in." };
  }
  return { ok: true, user };
}

export async function assertActionAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }
  if (!isAdminRole(user.role)) {
    return { ok: false, error: "Administrator privileges required." };
  }
  return { ok: true, user };
}

export function generateResetToken() {
  const raw = crypto.randomBytes(24).toString("hex");
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hash };
}

export function hashResetToken(raw) {
  return crypto.createHash("sha256").update(String(raw || "")).digest("hex");
}
