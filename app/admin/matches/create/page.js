import Link from "next/link";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { CreateMatchClient } from "@/components/admin/CreateMatchClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Create Match" };

export default async function AdminCreateMatchPage() {
  const db = await getDb();
  const [sports, leagues, teams] = await Promise.all([
    db.collection(COLLECTIONS.SPORTS).find({}).sort({ sortOrder: 1 }).toArray(),
    db.collection(COLLECTIONS.LEAGUES).find({}).sort({ name: 1 }).toArray(),
    db.collection(COLLECTIONS.TEAMS).find({}).sort({ name: 1 }).toArray(),
  ]);

  return (
    <div className="space-y-5">
      <Link
        href="/admin/matches"
        className="inline-flex items-center gap-1.5 text-xs text-rp-muted hover:text-white"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Matches
      </Link>

      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <PlusCircle className="w-6 h-6 text-rp-green" />
          Schedule New Match
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Create a sports fixture with auto-generated virtual prediction markets.
        </p>
      </div>

      <CreateMatchClient
        sports={serializeDoc(sports)}
        leagues={serializeDoc(leagues)}
        teams={serializeDoc(teams)}
      />
    </div>
  );
}
