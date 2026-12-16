import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { MatchDetailClient } from "@/components/matches/MatchDetailClient";
import { getMatchDetail, getUserPredictions } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const match = await getMatchDetail(id);
  if (!match) return { title: "Match Not Found" };
  return {
    title: `${match.teamA?.name} vs ${match.teamB?.name}`,
  };
}

export default async function MatchDetailPage({ params }) {
  const { id } = await params;
  const [match, user] = await Promise.all([
    getMatchDetail(id),
    getCurrentUser(),
  ]);

  if (!match) {
    notFound();
  }

  let userPredictions = [];
  if (user) {
    const res = await getUserPredictions(user.id, { matchId: id, limit: 25 });
    userPredictions = res.items;
  }

  return (
    <AppShell>
      <MatchDetailClient
        initialMatch={match}
        userPredictions={userPredictions}
      />
    </AppShell>
  );
}
