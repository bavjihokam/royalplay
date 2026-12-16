"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, withDbTransaction } from "@/lib/mongodb";
import {
  COLLECTIONS, ROLES, USER_STATUS, TRANSACTION_TYPES, ensureIndexes, } from "@/models/collections";
import {
  hashPassword, verifyPassword, setSessionCookie, clearSessionCookie, generateResetToken, hashResetToken, assertActionAuth, } from "@/lib/auth";
import {
  sanitizeEmail, validateUsername, validatePassword, sanitizeText, } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAppSettings } from "@/lib/settings";
import { creditWallet, ensureWallet } from "@/lib/wallet";
import { createNotification } from "@/lib/notifications";
import { toObjectId } from "@/lib/db-utils";

export async function registerAction(_prevState, formData) {
  const email = sanitizeEmail(formData.get("email"));
  const usernameRes = validateUsername(formData.get("username"));
  const passwordRes = validatePassword(formData.get("password"));
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!email) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!usernameRes.ok) {
    return { ok: false, error: usernameRes.error };
  }
  if (!passwordRes.ok) {
    return { ok: false, error: passwordRes.error };
  }
  if (confirmPassword !== passwordRes.value) {
    return { ok: false, error: "Passwords do not match." };
  }

  const rl = checkRateLimit(`register:${email}`, { limit: 6, windowMs: 300_000 });
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many registration attempts. Please try again in ${rl.retryAfterSec}s.`,
    };
  }

  const settings = await getAppSettings();
  if (settings.allowRegistrations === false) {
    return { ok: false, error: "New registrations are currently disabled by admin." };
  }

  const db = await getDb();
  await ensureIndexes(db);

  const existing = await db.collection(COLLECTIONS.USERS).findOne({
    $or: [
      { email },
      { username: { $regex: `^${usernameRes.value}$`, $options: "i" } },
    ],
  });

  if (existing) {
    if (existing.email === email) {
      return { ok: false, error: "An account with this email already exists." };
    }
    return { ok: false, error: "This username is already taken." };
  }

  const passwordHash = await hashPassword(passwordRes.value);
  const welcomeBonus = Number(settings.welcomeBonus || 1000);
  const now = new Date();

  let createdUser;
  try {
    createdUser = await withDbTransaction(async (txDb, session) => {
      const sOpts = session ? { session } : {};
      // Security: Role is ALWAYS strictly ROLES.USER on public registration
      const userDoc = {
        email,
        username: usernameRes.value,
        passwordHash,
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
        avatar: "",
        bio: "",
        emailVerified: false,
        notificationPrefs: {
          inApp: true,
          matchAlerts: true,
          browserPush: false,
        },
        lastLoginAt: now,
        createdAt: now,
        updatedAt: now,
      };

      const res = await txDb.collection(COLLECTIONS.USERS).insertOne(userDoc, sOpts);
      const userId = res.insertedId;

      await ensureWallet(txDb, userId, session);
      if (welcomeBonus > 0) {
        await creditWallet({
          db: txDb,
          session,
          userId,
          amount: welcomeBonus,
          type: TRANSACTION_TYPES.WELCOME_BONUS,
          reason: "RoyalPlay Welcome Bonus (INR)",
          referenceType: "registration",
          referenceId: userId.toString(),
          idempotencyKey: `welcome:${userId.toString()}`,
        });
      }

      await createNotification({
        userId,
        type: "welcome",
        title: "Welcome to RoyalPlay!",
        message: `Your account is active with ₹${welcomeBonus} welcome bonus! Deposit via UPI anytime or start predicting live sports.`,
        link: "/wallet",
        session,
      });

      return { id: userId.toString(), role: ROLES.USER, username: usernameRes.value };
    });
  } catch (err) {
    if (err?.code === 11000) {
      return { ok: false, error: "Email or username already registered." };
    }
    console.error("[registerAction error]", err);
    return { ok: false, error: "Registration failed. Please try again." };
  }

  await setSessionCookie(createdUser);
  revalidatePath("/");
  return { ok: true, redirectTo: "/" };
}

export async function loginAction(_prevState, formData) {
  const identifier = sanitizeText(formData.get("identifier") || formData.get("email"), 160).toLowerCase();
  const password = String(formData.get("password") || "");
  const nextPath = sanitizeText(formData.get("next") || "/", 120);

  if (!identifier || !password) {
    return { ok: false, error: "Please enter your email/username and password." };
  }

  const rl = checkRateLimit(`login:${identifier}`, { limit: 10, windowMs: 300_000 });
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many login attempts. Please wait ${rl.retryAfterSec}s.`,
    };
  }

  const db = await getDb();
  await ensureIndexes(db);

  const user = await db.collection(COLLECTIONS.USERS).findOne({
    $or: [
      { email: identifier },
      { username: { $regex: `^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } },
    ],
  });

  if (!user) {
    return { ok: false, error: "Invalid credentials." };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { ok: false, error: "Invalid credentials." };
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    return {
      ok: false,
      error: "This account has been suspended. Please contact platform support.",
    };
  }

  await db
    .collection(COLLECTIONS.USERS)
    .updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

  await setSessionCookie({ id: user._id.toString(), role: user.role });
  revalidatePath("/");

  const safeRedirect =
    nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : user.role === ROLES.ADMIN || user.role === ROLES.SUPER_ADMIN
      ? "/admin/dashboard"
      : "/";

  return { ok: true, redirectTo: safeRedirect, role: user.role };
}

export async function logoutAction() {
  await clearSessionCookie();
  revalidatePath("/");
  redirect("/login");
}

export async function requestPasswordResetAction(_prevState, formData) {
  const email = sanitizeEmail(formData.get("email"));
  if (!email) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const rl = checkRateLimit(`reset:${email}`, { limit: 5, windowMs: 300_000 });
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Please wait ${rl.retryAfterSec}s before requesting another reset.`,
    };
  }

  const db = await getDb();
  const user = await db.collection(COLLECTIONS.USERS).findOne({ email });

  if (!user) {
    return {
      ok: true,
      message:
        "If an account exists for that email, a secure password reset token has been generated.",
    };
  }

  const { raw, hash } = generateResetToken();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await db.collection(COLLECTIONS.USERS).updateOne(
    { _id: user._id },
    {
      $set: {
        resetTokenHash: hash,
        resetTokenExpiresAt: expiresAt,
        updatedAt: new Date(),
      },
    }
  );

  // Only return inline reset link during local development; production never leaks tokens
  const isLocalDev = process.env.NODE_ENV === "development";
  return {
    ok: true,
    message:
      "Password reset token generated (valid for 30 minutes). Contact support or configure SMTP to deliver reset emails automatically.",
    demoResetUrl: isLocalDev ? `/reset-password?token=${raw}` : null,
  };
}

export async function resetPasswordAction(_prevState, formData) {
  const token = sanitizeText(formData.get("token"), 120);
  const newPasswordRes = validatePassword(formData.get("password"));
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!token) return { ok: false, error: "Reset token is required." };
  if (!newPasswordRes.ok) return { ok: false, error: newPasswordRes.error };
  if (newPasswordRes.value !== confirmPassword) {
    return { ok: false, error: "Passwords do not match." };
  }

  const db = await getDb();
  const tokenHash = hashResetToken(token);
  const user = await db.collection(COLLECTIONS.USERS).findOne({
    resetTokenHash: tokenHash,
    resetTokenExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    return { ok: false, error: "Invalid or expired password reset token." };
  }

  const passwordHash = await hashPassword(newPasswordRes.value);
  await db.collection(COLLECTIONS.USERS).updateOne(
    { _id: user._id },
    {
      $set: { passwordHash, updatedAt: new Date() },
      $unset: { resetTokenHash: "", resetTokenExpiresAt: "" },
    }
  );

  return { ok: true, message: "Password updated successfully. You can now sign in." };
}

export async function changePasswordAction(_prevState, formData) {
  const auth = await assertActionAuth();
  if (!auth.ok) return auth;

  const currentPassword = String(formData.get("currentPassword") || "");
  const newPasswordRes = validatePassword(formData.get("newPassword"));
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!newPasswordRes.ok) return { ok: false, error: newPasswordRes.error };
  if (newPasswordRes.value !== confirmPassword) {
    return { ok: false, error: "New passwords do not match." };
  }

  const db = await getDb();
  const uid = toObjectId(auth.user.id);
  const userDoc = await db.collection(COLLECTIONS.USERS).findOne({ _id: uid });
  if (!userDoc) return { ok: false, error: "Account not found." };

  const valid = await verifyPassword(currentPassword, userDoc.passwordHash);
  if (!valid) return { ok: false, error: "Current password is incorrect." };

  const passwordHash = await hashPassword(newPasswordRes.value);
  await db
    .collection(COLLECTIONS.USERS)
    .updateOne({ _id: uid }, { $set: { passwordHash, updatedAt: new Date() } });

  return { ok: true, message: "Password updated securely." };
}
