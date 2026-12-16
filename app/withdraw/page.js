import Link from "next/link";
import { ArrowUpFromLine, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WithdrawClient } from "@/components/wallet/WithdrawClient";
import { requireAuth } from "@/lib/auth";
import { getWalletSummary } from "@/lib/wallet";
import { getAppSettings } from "@/lib/settings";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { toObjectId, serializeDoc } from "@/lib/db-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Withdraw INR" };

export default async function WithdrawPage() {
  const user = await requireAuth("/login?next=/withdraw");
  const [wallet, settings, db] = await Promise.all([
    getWalletSummary(user.id),
    getAppSettings(),
    getDb(),
  ]);

  const requests = await db
    .collection(COLLECTIONS.WITHDRAWAL_REQUESTS)
    .find({ userId: toObjectId(user.id) })
    .sort({ createdAt: -1 })
    .limit(30)
    .toArray();

  return (
    <AppShell>
      <div className="space-y-2">
        <Link
          href="/wallet"
          className="inline-flex items-center gap-1.5 text-xs text-rp-muted hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to INR Wallet
        </Link>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <ArrowUpFromLine className="w-6 h-6 text-rp-blue" />
          Withdraw Money (UPI / Bank)
        </h1>
        <p className="text-sm text-rp-muted">
          Submit a payout request to your UPI ID or Indian bank account. Admin verifies and releases funds with a Payout UTR.
        </p>
      </div>

      <WithdrawClient
        wallet={wallet}
        settings={settings}
        initialRequests={serializeDoc(requests)}
      />
    </AppShell>
  );
}
