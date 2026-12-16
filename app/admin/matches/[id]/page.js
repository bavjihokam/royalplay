import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getMatchDetail } from "@/lib/queries";
import { LiveMatchConsoleClient } from "@/components/admin/LiveMatchConsoleClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Live Match Console" };

export default async function AdminMatchDetailPage({ params }) {
  const { id } = await params;
  const match = await getMatchDetail(id);
  if (!match) notFound();

  return (
    <div className="space-y-4">
      <Link
        href="/admin/matches"
        className="inline-flex items-center gap-1.5 text-xs text-rp-muted hover:text-white"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Matches
      </Link>
      <LiveMatchConsoleClient match={match} />
    </div>
  );
}
