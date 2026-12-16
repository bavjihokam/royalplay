import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSportsApiStatus } from "@/services/sports-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return NextResponse.json(
      {
        ok: true,
        service: "RoyalPlay",
        database: "connected",
        sportsFeed: getSportsApiStatus(),
        realtime: global.__royalPlayIO ? "socket.io" : "polling",
        timestamp: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, database: "error", error: err?.message || "db ping failed" },
      { status: 503 }
    );
  }
}
