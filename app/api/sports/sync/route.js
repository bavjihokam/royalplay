import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isAdminRole } from "@/lib/permissions";
import { getSportsApiStatus, syncLiveSportsToMongo } from "@/services/sports-api";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { ok: true, status: getSportsApiStatus() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) {
    return NextResponse.json(
      { ok: false, error: "Administrator authentication required." },
      { status: 403 }
    );
  }
  const result = await syncLiveSportsToMongo({ force: true });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
