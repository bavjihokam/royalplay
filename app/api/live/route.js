import { NextResponse } from "next/server";
import { getMatches, getMatchDetail } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { MATCH_STATUS } from "@/models/collections";
import { syncLiveSportsToMongo } from "@/services/sports-api";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    // Polite non-blocking background auto-sync every 4 minutes
    syncLiveSportsToMongo({ force: false }).catch(() => {});

    const { searchParams } = new URL(request.url);
    const matchId = searchParams.get("matchId");
    const user = await getCurrentUser();

    if (matchId) {
      const match = await getMatchDetail(matchId);
      if (!match) {
        return NextResponse.json({ ok: false, error: "Match not found" }, { status: 404 });
      }
      return NextResponse.json(
        {
          ok: true,
          match,
          userBalance: user ? user.walletBalance : null,
          unreadNotifications: user ? user.unreadNotifications : 0,
          serverTime: new Date().toISOString(),
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const live = await getMatches({
      status: MATCH_STATUS.LIVE,
      limit: 24,
      onlyPrimaryMarket: true,
    });

    return NextResponse.json(
      {
        ok: true,
        matches: live.items,
        userBalance: user ? user.walletBalance : null,
        unreadNotifications: user ? user.unreadNotifications : 0,
        serverTime: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[/api/live error]", err);
    return NextResponse.json({ ok: false, error: "Live sync failed" }, { status: 500 });
  }
}
