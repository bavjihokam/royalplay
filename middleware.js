import { NextResponse } from "next/server";

const PROTECTED_USER_PREFIXES = [
  "/my-predictions",
  "/wallet",
  "/deposit",
  "/withdraw",
  "/transactions",
  "/notifications",
  "/profile",
  "/settings",
];

function decodeBase64Url(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function verifyEdgeToken(token) {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const secret = process.env.AUTH_SECRET;
    if (!secret) return null;

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const macBuf = await crypto.subtle.sign("HMAC", key, enc.encode(encoded));
    const macBytes = new Uint8Array(macBuf);
    let bin = "";
    for (let i = 0; i < macBytes.length; i++) {
      bin += String.fromCharCode(macBytes[i]);
    }
    const expectedSig = btoa(bin)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");

    if (expectedSig !== sig) return null;

    const payload = JSON.parse(decodeBase64Url(encoded));
    if (!payload?.uid || !payload?.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const isPrivateUserPath = PROTECTED_USER_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!isAdminPath && !isPrivateUserPath) {
    return NextResponse.next();
  }

  const token = request.cookies.get("rp_session")?.value;
  const session = await verifyEdgeToken(token);

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminPath && session.role !== "admin" && session.role !== "super_admin") {
    const homeUrl = new URL("/", request.url);
    homeUrl.searchParams.set("error", "unauthorized");
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/my-predictions/:path*",
    "/wallet/:path*",
    "/deposit/:path*",
    "/withdraw/:path*",
    "/transactions/:path*",
    "/notifications/:path*",
    "/profile/:path*",
    "/settings/:path*",
  ],
};
