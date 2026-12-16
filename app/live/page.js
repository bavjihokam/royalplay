import { Radio } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LiveMatchesBoard } from "@/components/matches/LiveMatchesBoard";
import { getMatches, getSportsWithCounts } from "@/lib/queries";
import { MATCH_STATUS } from "@/models/collections";
import { syncLiveSportsToMongo } from "@/services/sports-api";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live Matches" };

export default async function LivePage() {
  syncLiveSportsToMongo({ force: false }).catch(() => {});
  const [liveRes, sports] = await Promise.all([
    getMatches({ status: MATCH_STATUS.LIVE, limit: 40 }),
    getSportsWithCounts(),
  ]);

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2.5">
            <Radio className="w-6 h-6 text-rp-green animate-pulse" />
            Live Sports Arena
          </h1>
          <p className="text-sm text-rp-muted mt-1">
            Real-time scores, match telemetry, and open in-play virtual prediction markets.
          </p>
        </div>
      </div>

      <LiveMatchesBoard initialMatches={liveRes.items} sports={sports} />
    </AppShell>
  );
}
