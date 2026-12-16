import { Trophy } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { SportsManagerClient } from "@/components/admin/SportsManagerClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Sports, Leagues & Teams" };

export default async function AdminSportsPage() {
  const db = await getDb();
  const [sports, leagues, teams] = await Promise.all([
    db.collection(COLLECTIONS.SPORTS).find({}).sort({ sortOrder: 1, name: 1 }).toArray(),
    db.collection(COLLECTIONS.LEAGUES).find({}).sort({ sportSlug: 1, name: 1 }).toArray(),
    db.collection(COLLECTIONS.TEAMS).find({}).sort({ sportSlug: 1, name: 1 }).toArray(),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <Trophy className="w-6 h-6 text-rp-green" />
          Sports, Leagues & Teams
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Configure sports categories, tournaments, and team crests/logos for RoyalPlay fixtures.
        </p>
      </div>

      <SportsManagerClient
        sports={serializeDoc(sports)}
        leagues={serializeDoc(leagues)}
        teams={serializeDoc(teams)}
      />
    </div>
  );
}
